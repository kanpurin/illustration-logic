import Std

namespace IllustrationLogic

-- Reference enumeration of every binary line, with a selectable predicate
-- representing the run clues and the already entered squares.
def binaryLines : Nat → List (List Bool)
  | 0 => [[]]
  | n + 1 => (binaryLines n).map (Bool.false :: ·) ++ (binaryLines n).map (Bool.true :: ·)

theorem binaryLines_complete (xs : List Bool) : xs ∈ binaryLines xs.length := by
  induction xs with
  | nil => simp [binaryLines]
  | cons x xs ih =>
    cases x <;> simp [binaryLines, List.mem_append, List.mem_map, ih]

theorem binaryLines_sound (n : Nat) (xs : List Bool)
    (h : xs ∈ binaryLines n) : xs.length = n := by
  induction n generalizing xs with
  | zero => simpa [binaryLines] using h
  | succ n ih =>
    simp only [binaryLines, List.mem_append, List.mem_map] at h
    rcases h with ⟨ys, hy, rfl⟩ | ⟨ys, hy, rfl⟩
    · simp [ih ys hy]
    · simp [ih ys hy]

def solutions (n : Nat) (accept : List Bool → Bool) : List (List Bool) :=
  (binaryLines n).filter accept

theorem solutions_spec (n : Nat) (accept : List Bool → Bool) (xs : List Bool) :
    xs ∈ solutions n accept ↔ xs.length = n ∧ accept xs = true := by
  constructor
  · intro h
    have h' := List.mem_filter.mp h
    exact ⟨binaryLines_sound n xs h'.1, h'.2⟩
  · rintro ⟨hlen, ha⟩
    apply List.mem_filter.mpr
    exact ⟨hlen ▸ binaryLines_complete xs, ha⟩

def forced (n : Nat) (accept : List Bool → Bool) (i : Nat) (v : Bool) : Bool :=
  (solutions n accept).all (fun xs => xs[i]? == some v)

theorem forced_sound (n : Nat) (accept : List Bool → Bool) (i : Nat) (v : Bool)
    (h : forced n accept i v = true) (xs : List Bool)
    (hlen : xs.length = n) (ha : accept xs = true) : xs[i]? = some v := by
  have hm := (solutions_spec n accept xs).2 ⟨hlen, ha⟩
  have hall := List.all_eq_true.mp h xs hm
  simpa using hall

theorem no_solution (n : Nat) (accept : List Bool → Bool)
    (h : solutions n accept = []) :
    ¬ ∃ xs : List Bool, xs.length = n ∧ accept xs = true := by
  rintro ⟨xs, hlen, ha⟩
  have hm := (solutions_spec n accept xs).2 ⟨hlen, ha⟩
  simp [h] at hm

theorem unique_solution (n : Nat) (accept : List Bool → Bool) (answer : List Bool)
    (h : solutions n accept = [answer]) :
    answer.length = n ∧ accept answer = true ∧
      ∀ xs : List Bool, xs.length = n → accept xs = true → xs = answer := by
  have hm : answer ∈ solutions n accept := by simp [h]
  have hv := (solutions_spec n accept answer).1 hm
  refine ⟨hv.1, hv.2, ?_⟩
  intro xs hlen ha
  have hx := (solutions_spec n accept xs).2 ⟨hlen, ha⟩
  simpa [h] using hx

def runLengthsAux : List Bool → Nat → List Nat
  | [], 0 => []
  | [], count + 1 => [count + 1]
  | true :: rest, count => runLengthsAux rest (count + 1)
  | false :: rest, 0 => runLengthsAux rest 0
  | false :: rest, count + 1 => (count + 1) :: runLengthsAux rest 0

def runLengths (line : List Bool) : List Nat := runLengthsAux line 0

-- 0 = unknown, 1 = white, 2 = black; the API uses Naturals.
def agreesMarks : List Nat → List Bool → Bool
  | [], [] => true
  | mark :: marks, cell :: cells =>
    (mark == 0 || mark == (if cell then 2 else 1)) && agreesMarks marks cells
  | _, _ => false

def accepts (clue marks : List Nat) (line : List Bool) : Bool :=
  (runLengths line == clue) && agreesMarks marks line

def lineSolutions (clue marks : List Nat) : List (List Bool) :=
  solutions marks.length (accepts clue marks)

def checkLineFlat (clue marks : List Nat) (i : Nat) (v : Bool) : Bool :=
  !(lineSolutions clue marks).isEmpty && forced marks.length (accepts clue marks) i v

theorem checkLineFlat_sound (clue marks : List Nat) (i : Nat) (v : Bool)
    (h : checkLineFlat clue marks i v = true) (line : List Bool)
    (hlen : line.length = marks.length) (hclue : runLengths line = clue)
    (hmarks : agreesMarks marks line = true) : line[i]? = some v := by
  have hf := (Bool.and_eq_true_iff.mp h).2
  apply forced_sound marks.length (accepts clue marks) i v hf line hlen
  simp [accepts, hclue, hmarks]

-- A block is preceded by any number of white squares and, unless it
-- is the last block, followed by a mandatory white square.
def blockPrefix (gap block : Nat) (last : Bool) : List Bool :=
  List.replicate gap false ++ List.replicate block true ++
    (if last then [] else [false])

def placements : List Nat → Nat → List (List Bool)
  | [], n => [List.replicate n false]
  | block :: rest, n =>
    if block = 0 then [] else
      (List.range (n+1)).flatMap fun gap =>
        let pre := blockPrefix gap block rest.isEmpty
        if pre.length ≤ n then (placements rest (n-pre.length)).map (pre ++ ·)
        else []

def Placement : List Nat → Nat → List Bool → Prop
  | [], n, line => line = List.replicate n false
  | block :: rest, n, line =>
    block ≠ 0 ∧ ∃ gap suffix,
      gap ≤ n ∧ (blockPrefix gap block rest.isEmpty).length ≤ n ∧
      line = blockPrefix gap block rest.isEmpty ++ suffix ∧
      Placement rest (n-(blockPrefix gap block rest.isEmpty).length) suffix

theorem placements_spec (clue : List Nat) (n : Nat) (line : List Bool) :
    line ∈ placements clue n ↔ Placement clue n line := by
  induction clue generalizing n line with
  | nil => simp [placements, Placement]
  | cons block rest ih =>
    by_cases hb : block = 0
    · simp [placements, Placement, hb]
    · simp only [placements, Placement, hb, ite_false,
        List.mem_flatMap, List.mem_range]
      constructor
      · rintro ⟨gap, hg, hp⟩
        split at hp
        · obtain ⟨suffix, hs, he⟩ := List.mem_map.mp hp
          exact ⟨hb, gap, suffix, by omega, by assumption, he.symm, (ih _ _).1 hs⟩
        · simp at hp
      · rintro ⟨_, gap, suffix, hg, hp, he, hs⟩
        refine ⟨gap, by omega, ?_⟩
        simp only [hp, ite_true]
        exact List.mem_map.mpr ⟨suffix, (ih _ _).2 hs, he.symm⟩

def fastLineSolutions (clue marks : List Nat) : List (List Bool) :=
  (placements clue marks.length).filter (agreesMarks marks)

def checkLineFast (clue marks : List Nat) (i : Nat) (v : Bool) : Bool :=
  let lines := fastLineSolutions clue marks
  !lines.isEmpty && lines.all (fun line => line[i]? == some v)

theorem checkLineFast_sound (clue marks : List Nat) (i : Nat) (v : Bool)
    (h : checkLineFast clue marks i v = true) (line : List Bool)
    (hp : Placement clue marks.length line) (hm : agreesMarks marks line = true) :
    line[i]? = some v := by
  have hs : line ∈ fastLineSolutions clue marks :=
    List.mem_filter.mpr ⟨(placements_spec clue marks.length line).2 hp, hm⟩
  have hall := (Bool.and_eq_true_iff.mp h).2
  simpa using List.all_eq_true.mp hall line hs

def checkChangesFast (clue marks ids : List Nat) (values : List Bool) : Bool :=
  let lines := fastLineSolutions clue marks
  !lines.isEmpty && (ids.zip values).all (fun change =>
    lines.all (fun line => line[change.1]? == some change.2))

theorem checkChangesFast_sound (clue marks ids : List Nat) (values : List Bool)
    (h : checkChangesFast clue marks ids values = true) (i : Nat) (v : Bool)
    (hc : (i,v) ∈ ids.zip values) (line : List Bool)
    (hp : Placement clue marks.length line) (hm : agreesMarks marks line = true) :
    line[i]? = some v := by
  have hs : line ∈ fastLineSolutions clue marks :=
    List.mem_filter.mpr ⟨(placements_spec clue marks.length line).2 hp, hm⟩
  have hall := List.all_eq_true.mp (Bool.and_eq_true_iff.mp h).2 (i,v) hc
  simpa using List.all_eq_true.mp hall line hs

def conflictFast (clue marks : List Nat) : Bool :=
  (fastLineSolutions clue marks).isEmpty

theorem conflictFast_sound (clue marks : List Nat)
    (h : conflictFast clue marks = true) :
    ¬ ∃ line, Placement clue marks.length line ∧ agreesMarks marks line = true := by
  rintro ⟨line, hp, hm⟩
  have hs : line ∈ fastLineSolutions clue marks :=
    List.mem_filter.mpr ⟨(placements_spec clue marks.length line).2 hp, hm⟩
  have hn : fastLineSolutions clue marks = [] := by simpa [conflictFast] using h
  simp [hn] at hs

def answerFlat (clues : List (List Nat)) (lines : List (List Bool)) : Bool :=
  (clues.length == lines.length) &&
    (clues.zip lines).all (fun pair => runLengths pair.2 == pair.1)

theorem answerFlat_sound (clues : List (List Nat)) (lines : List (List Bool))
    (h : answerFlat clues lines = true) :
    clues.length = lines.length ∧
      ∀ pair ∈ clues.zip lines, runLengths pair.2 = pair.1 := by
  have h' := Bool.and_eq_true_iff.mp h
  refine ⟨by simpa using h'.1, ?_⟩
  intro pair hp
  simpa using List.all_eq_true.mp h'.2 pair hp

-- Abstract branching invariant for the complete search. Each valid
-- completion belongs to at least one child and the two children are disjoint.
def Extends (marks : Nat → Option Bool) (answer : Nat → Bool) : Prop :=
  ∀ i v, marks i = some v → answer i = v

def setMark (marks : Nat → Option Bool) (position : Nat) (v : Bool) : Nat → Option Bool :=
  fun i => if i = position then some v else marks i

theorem branch_cover (marks : Nat → Option Bool) (answer : Nat → Bool)
    (position : Nat) (h : Extends marks answer) :
    Extends (setMark marks position false) answer ∨ Extends (setMark marks position true) answer := by
  have extend : Extends (setMark marks position (answer position)) answer := by
    intro i v hv
    by_cases hi : i = position
    · subst i
      simpa [setMark] using hv
    · apply h i v
      simpa [setMark, hi] using hv
  cases ha : answer position
  · exact Or.inl (ha ▸ extend)
  · exact Or.inr (ha ▸ extend)

theorem branch_disjoint (marks : Nat → Option Bool) (answer : Nat → Bool) (position : Nat) :
    ¬ (Extends (setMark marks position false) answer ∧
      Extends (setMark marks position true) answer) := by
  rintro ⟨h₁,h₂⟩
  have hf := h₁ position false (by simp [setMark])
  have ht := h₂ position true (by simp [setMark])
  simp [hf] at ht

#print axioms binaryLines_complete
#print axioms solutions_spec
#print axioms unique_solution
#print axioms checkLineFlat_sound
#print axioms placements_spec
#print axioms checkLineFast_sound
#print axioms checkChangesFast_sound
#print axioms conflictFast_sound
#print axioms answerFlat_sound
#print axioms branch_cover
#print axioms branch_disjoint

end IllustrationLogic




