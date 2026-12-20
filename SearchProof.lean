import Verified

namespace IllustrationLogic

abbrev Assignment := Nat × Bool
abbrev Constraint := List Nat × List Nat

def value (answer : List Bool) (i : Nat) : Bool :=
  answer[i]?.getD false

def Agrees (answer : List Bool) (p : List Assignment) : Prop :=
  ∀ i v, (i,v) ∈ p → value answer i = v

def known (p : List Assignment) (i : Nat) : Nat :=
  match p with
  | [] => 0
  | (j,v) :: rest => if i = j then (if v then 2 else 1) else known rest i

theorem known_compatible (answer : List Bool) (p : List Assignment)
    (h : Agrees answer p) (i : Nat) :
    known p i = 0 ∨ known p i = (if value answer i then 2 else 1) := by
  induction p with
  | nil => simp [known]
  | cons head rest ih =>
    rcases head with ⟨j,v⟩
    by_cases he : i = j
    · subst i
      have hv := h j v (by simp)
      simp [known, hv]
    · simpa [known, he] using ih (fun k b hk => h k b (by simp [hk]))

def projectMarks (p : List Assignment) (ids : List Nat) : List Nat :=
  ids.map (known p)
def projectValues (s : List Bool) (ids : List Nat) : List Bool :=
  ids.map (value s)

theorem projection_agrees (s : List Bool) (p : List Assignment) (ids : List Nat)
    (h : Agrees s p) : agreesMarks (projectMarks p ids) (projectValues s ids) = true := by
  induction ids with
  | nil => rfl
  | cons i ids ih =>
    have hc := known_compatible s p h i
    unfold projectMarks projectValues at ih
    rcases hc with hc | hc
    · simp [projectMarks, projectValues, agreesMarks, hc, ih]
    · simp [projectMarks, projectValues, agreesMarks, hc, ih]

def Satisfies (cs : List Constraint) (s : List Bool) : Prop :=
  ∀ c ∈ cs, Placement c.2 c.1.length (projectValues s c.1)

theorem constraint_valid (cs : List Constraint) (s : List Bool) (c : Constraint)
    (h : Satisfies cs s) (hc : c ∈ cs) (p : List Assignment) :
    Placement c.2 (projectMarks p c.1).length (projectValues s c.1) := by
  simpa [projectMarks] using h c hc

inductive SearchCertificate where
  | conflict (line : Nat)
  | answer
  | force (line : Nat) (position : Nat) (isBlack : Bool) (next : SearchCertificate)
  | split (square : Nat) (whiteBranch : SearchCertificate) (blackBranch : SearchCertificate)

def coversAnswer (n : Nat) (p : List Assignment) (answer : List Bool) : Bool :=
  (List.range n).all (fun i => p.contains (i,value answer i))

theorem covered_answer (n : Nat) (p : List Assignment) (s answer : List Bool)
    (h : coversAnswer n p answer = true) (hs : Agrees s p)
    (hlen : s.length = n) (halen : answer.length = n) : s = answer := by
  apply List.ext_getElem
  · omega
  · intro i hi hj
    have hn : i < n := by omega
    have hm : (i,value answer i) ∈ p := by
      simpa using List.all_eq_true.mp h i (List.mem_range.mpr hn)
    have hv := hs i (value answer i) hm
    simpa [value, List.getElem?_eq_getElem hi, List.getElem?_eq_getElem hj] using hv

def verifySearch (cs : List Constraint) (n : Nat) (answer : Option (List Bool))
    (p : List Assignment) : SearchCertificate → Bool
  | .conflict line =>
    match cs[line]? with
    | none => false
    | some c => conflictFast c.2 (projectMarks p c.1)
  | .answer =>
    match answer with
    | none => false
    | some a => (a.length == n) && coversAnswer n p a
  | .force line position v next =>
    match cs[line]? with
    | none => false
    | some c =>
      match c.1[position]? with
      | none => false
      | some i => checkLineFast c.2 (projectMarks p c.1) position v &&
          verifySearch cs n answer ((i,v) :: p) next
  | .split i white black =>
    verifySearch cs n answer ((i,false) :: p) white &&
      verifySearch cs n answer ((i,true) :: p) black

theorem cons_agrees (s : List Bool) (p : List Assignment) (i : Nat) (v : Bool)
    (ha : Agrees s p) (hv : value s i = v) : Agrees s ((i,v) :: p) := by
  intro j b h
  rcases List.mem_cons.mp h with he | hm
  · cases he
    exact hv
  · exact ha j b hm

theorem verifySearch_sound (cs : List Constraint) (n : Nat) (answer : Option (List Bool))
    (p : List Assignment) (cert : SearchCertificate) (s : List Bool)
    (h : verifySearch cs n answer p cert = true) (hlen : s.length = n)
    (hv : Satisfies cs s) (ha : Agrees s p) : answer = some s := by
  induction cert generalizing p with
  | conflict line =>
    simp only [verifySearch] at h
    split at h
    · contradiction
    · rename_i c hc
      have hm : c ∈ cs := List.mem_of_getElem? hc
      exact False.elim (conflictFast_sound c.2 (projectMarks p c.1) h
        ⟨projectValues s c.1, constraint_valid cs s c hv hm p, projection_agrees s p c.1 ha⟩)
  | answer =>
    cases answer with
    | none => simp [verifySearch] at h
    | some a =>
      have h' := Bool.and_eq_true_iff.mp h
      have eq : s = a := covered_answer n p s a h'.2 ha hlen (by simpa using h'.1)
      exact congrArg some eq.symm
  | force line position v next ih =>
    simp only [verifySearch] at h
    split at h
    · contradiction
    · rename_i c hc
      split at h
      · contradiction
      · rename_i i hi
        have hm : c ∈ cs := List.mem_of_getElem? hc
        have h' := Bool.and_eq_true_iff.mp h
        have hf := checkLineFast_sound c.2 (projectMarks p c.1) position v h'.1
          (projectValues s c.1) (constraint_valid cs s c hv hm p) (projection_agrees s p c.1 ha)
        have hval : value s i = v := by simpa [projectValues, List.getElem?_map, hi] using hf
        exact ih ((i,v)::p) h'.2 (cons_agrees s p i v ha hval)
  | split i white black ihw ihb =>
    have h' := Bool.and_eq_true_iff.mp h
    cases he : value s i
    · exact ihw ((i,false)::p) h'.1 (cons_agrees s p i false ha he)
    · exact ihb ((i,true)::p) h'.2 (cons_agrees s p i true ha he)

def certificateFlat (ids clues : List (List Nat)) (n : Nat)
    (answer : Option (List Bool)) (fixedIds : List Nat) (fixedValues : List Bool)
    (cert : SearchCertificate) : Bool :=
  verifySearch (ids.zip clues) n answer (fixedIds.zip fixedValues) cert

theorem certificateFlat_sound (ids clues : List (List Nat)) (n : Nat)
    (answer : Option (List Bool)) (fixedIds : List Nat) (fixedValues : List Bool)
    (cert : SearchCertificate)
    (h : certificateFlat ids clues n answer fixedIds fixedValues cert = true)
    (s : List Bool) (hlen : s.length = n) (hv : Satisfies (ids.zip clues) s)
    (ha : Agrees s (fixedIds.zip fixedValues)) :
    answer = some s :=
  verifySearch_sound (ids.zip clues) n answer (fixedIds.zip fixedValues) cert s h hlen hv ha

def fullMarks (line : List Bool) : List Nat :=
  line.map (fun v => if v then 2 else 1)

theorem fullMarks_eq (line other : List Bool)
    (h : agreesMarks (fullMarks line) other = true) : other = line := by
  induction line generalizing other with
  | nil => cases other <;> simp_all [agreesMarks, fullMarks]
  | cons v rest ih =>
    cases other with
    | nil => simp [agreesMarks, fullMarks] at h
    | cons w tail =>
      cases v <;> cases w <;> simp [agreesMarks, fullMarks] at h
      all_goals exact congrArg (fun xs => _ :: xs) (ih tail (by simpa [fullMarks] using h))

def placedLine (clue : List Nat) (line : List Bool) : Bool :=
  !conflictFast clue (fullMarks line)

theorem placedLine_sound (clue : List Nat) (line : List Bool)
    (h : placedLine clue line = true) : Placement clue line.length line := by
  unfold placedLine conflictFast at h
  cases hl : fastLineSolutions clue (fullMarks line) with
  | nil => simp [hl] at h
  | cons other rest =>
    have hm : other ∈ fastLineSolutions clue (fullMarks line) := by simp [hl]
    have h' := List.mem_filter.mp hm
    have he := fullMarks_eq line other h'.2
    have hp := (placements_spec clue (fullMarks line).length other).1 h'.1
    simpa [he, fullMarks] using hp

def answerPlacementFlat (ids clues : List (List Nat)) (answer : List Bool) : Bool :=
  (ids.zip clues).all (fun c => placedLine c.2 (projectValues answer c.1))

theorem answerPlacementFlat_sound (ids clues : List (List Nat)) (answer : List Bool)
    (h : answerPlacementFlat ids clues answer = true) : Satisfies (ids.zip clues) answer := by
  intro c hc
  have hp := placedLine_sound c.2 (projectValues answer c.1) (List.all_eq_true.mp h c hc)
  simpa [projectValues] using hp

theorem certified_none (ids clues : List (List Nat)) (n : Nat)
    (cert : SearchCertificate) (h : certificateFlat ids clues n none [] [] cert = true) :
    ¬ ∃ s, s.length = n ∧ Satisfies (ids.zip clues) s := by
  rintro ⟨s, hlen, hv⟩
  have he := certificateFlat_sound ids clues n none [] [] cert h s hlen hv (by simp [Agrees])
  contradiction

theorem certified_unique (ids clues : List (List Nat)) (n : Nat) (a : List Bool)
    (cert : SearchCertificate) (h : certificateFlat ids clues n (some a) [] [] cert = true)
    (hlen : a.length = n) (ha : answerPlacementFlat ids clues a = true) :
    a.length = n ∧ Satisfies (ids.zip clues) a ∧
      ∀ s, s.length = n → Satisfies (ids.zip clues) s → s = a := by
  refine ⟨hlen, answerPlacementFlat_sound ids clues a ha, ?_⟩
  intro s hs hv
  have he := certificateFlat_sound ids clues n (some a) [] [] cert h s hs hv (by simp [Agrees])
  simpa using he.symm

theorem certified_multiple (ids clues : List (List Nat)) (n : Nat) (a b : List Bool)
    (ha : a.length = n ∧ answerPlacementFlat ids clues a = true)
    (hb : b.length = n ∧ answerPlacementFlat ids clues b = true) (hne : a ≠ b) :
    ∃ x y, x ≠ y ∧ x.length = n ∧ y.length = n ∧
      Satisfies (ids.zip clues) x ∧ Satisfies (ids.zip clues) y :=
  ⟨a,b,hne,ha.1,hb.1,answerPlacementFlat_sound ids clues a ha.2,
    answerPlacementFlat_sound ids clues b hb.2⟩

def multipleFlat (ids clues : List (List Nat)) (n : Nat) (a b : List Bool) : Bool :=
  ((a.length == n) && (b.length == n)) &&
    ((a != b) && (answerPlacementFlat ids clues a && answerPlacementFlat ids clues b))

theorem multipleFlat_sound (ids clues : List (List Nat)) (n : Nat) (a b : List Bool)
    (h : multipleFlat ids clues n a b = true) :
    ∃ x y, x ≠ y ∧ x.length = n ∧ y.length = n ∧
      Satisfies (ids.zip clues) x ∧ Satisfies (ids.zip clues) y := by
  have hp := Bool.and_eq_true_iff.mp h
  have hl := Bool.and_eq_true_iff.mp hp.1
  have hn := Bool.and_eq_true_iff.mp hp.2
  have hv := Bool.and_eq_true_iff.mp hn.2
  exact certified_multiple ids clues n a b ⟨by simpa using hl.1,hv.1⟩
    ⟨by simpa using hl.2,hv.2⟩ (by simpa using hn.1)

#print axioms certificateFlat_sound
#print axioms certified_none
#print axioms certified_unique
#print axioms certified_multiple
#print axioms multipleFlat_sound
end IllustrationLogic
