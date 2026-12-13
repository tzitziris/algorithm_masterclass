import type { CodeSample } from "@/lib/code/types";

/**
 * Separate chaining (cp-* put, cg-* get, cr-* remove) and linear probing
 * (pp-* put, pg-* get, pr-* remove with a mark, nr-* the wrong removal).
 */
export const collisionCode: CodeSample = {
  java: `
// --- Αλυσίδες: κάθε κάδος είναι η αρχή μιας λίστας ---
void put(String key, int value) { //@cp-begin
    int b = bucket(key); //@cp-home
    Node last = null;
    for (Node e = table[b]; e != null; e = e.next) {
        if (e.key.equals(key)) { //@cp-cmp
            e.value = value; return; //@cp-same
        }
        last = e;
    }
    Node node = new Node(key, value);
    if (last == null) table[b] = node; else last.next = node; //@cp-add
} //@cp-end

Integer get(String key) { //@cg-begin
    for (Node e = table[bucket(key)]; e != null; e = e.next) //@cg-home
        if (e.key.equals(key)) //@cg-cmp
            return e.value; //@cg-hit
    return null; //@cg-none
} //@cg-end

void remove(String key) { //@cr-begin
    int b = bucket(key); //@cr-home
    Node prev = null;
    for (Node e = table[b]; e != null; prev = e, e = e.next)
        if (e.key.equals(key)) { //@cr-cmp
            if (prev == null) table[b] = e.next; else prev.next = e.next; //@cr-cut
            return;
        }
} //@cr-none,cr-end

// --- Διαδοχικοί κάδοι: ένα ζεύγος ανά κάδο ---
void put(String key, int value) { //@pp-begin
    int i = bucket(key), free = -1; //@pp-home
    for (int step = 0; step < m; step++, i = (i + 1) % m) { //@pp-next
        Slot s = slots[i];
        if (s == null) { if (free < 0) free = i; break; } //@pp-empty
        if (s == DELETED) { if (free < 0) free = i; } //@pp-tomb
        else if (s.key.equals(key)) { s.value = value; return; } //@pp-same
    }
    if (free < 0) throw new IllegalStateException("γεμάτος"); //@pp-full
    slots[free] = new Slot(key, value); //@pp-set
} //@pp-end

Integer get(String key) { //@pg-begin
    int i = bucket(key); //@pg-home
    for (int step = 0; step < m; step++, i = (i + 1) % m) { //@pg-next
        Slot s = slots[i];
        if (s == null) return null; //@pg-none
        if (s != DELETED && s.key.equals(key)) return s.value; //@pg-hit
    }
    return null;
} //@pg-end

void remove(String key) { //@pr-begin
    int i = bucket(key); //@pr-home
    for (int step = 0; step < m; step++, i = (i + 1) % m) { //@pr-next
        Slot s = slots[i];
        if (s == null) return; //@pr-none
        if (s != DELETED && s.key.equals(key)) {
            slots[i] = DELETED; return;      // όχι null //@pr-set
        }
    }
} //@pr-end

// ΛΑΘΟΣ: ο άδειος κάδος κόβει τον δρόμο των επόμενων
void removeWrong(String key) { //@nr-begin
    int i = bucket(key); //@nr-home
    while (slots[i] != null && !slots[i].key.equals(key))
        i = (i + 1) % m; //@nr-next
    slots[i] = null; //@nr-set
} //@nr-none,nr-end`,
  python: `
# --- Αλυσίδες: κάθε κάδος είναι η αρχή μιας λίστας ---
def put(self, key, value):  #@cp-begin
    b = self.bucket(key)  #@cp-home
    last, e = None, self.table[b]
    while e:
        if e.key == key:  #@cp-cmp
            e.value = value; return  #@cp-same
        last, e = e, e.next
    node = Node(key, value)
    if last is None: self.table[b] = node
    else: last.next = node  #@cp-add,cp-end

def get(self, key):  #@cg-begin
    e = self.table[self.bucket(key)]  #@cg-home
    while e:
        if e.key == key:  #@cg-cmp
            return e.value  #@cg-hit
        e = e.next
    return None  #@cg-none,cg-end

def remove(self, key):  #@cr-begin
    b = self.bucket(key)  #@cr-home
    prev, e = None, self.table[b]
    while e:
        if e.key == key:  #@cr-cmp
            if prev is None: self.table[b] = e.next
            else: prev.next = e.next  #@cr-cut
            return
        prev, e = e, e.next
    return  #@cr-none,cr-end

# --- Διαδοχικοί κάδοι: ένα ζεύγος ανά κάδο ---
def put(self, key, value):  #@pp-begin
    i, free = self.bucket(key), None  #@pp-home
    for _ in range(self.m):
        s = self.slots[i]
        if s is None:
            if free is None: free = i
            break  #@pp-empty
        if s is DELETED:
            if free is None: free = i  #@pp-tomb
        elif s.key == key:
            s.value = value; return  #@pp-same
        i = (i + 1) % self.m  #@pp-next
    if free is None: raise RuntimeError("γεμάτος")  #@pp-full
    self.slots[free] = Slot(key, value)  #@pp-set,pp-end

def get(self, key):  #@pg-begin
    i = self.bucket(key)  #@pg-home
    for _ in range(self.m):
        s = self.slots[i]
        if s is None: return None  #@pg-none
        if s is not DELETED and s.key == key: return s.value  #@pg-hit
        i = (i + 1) % self.m  #@pg-next
    return None  #@pg-end

def remove(self, key):  #@pr-begin
    i = self.bucket(key)  #@pr-home
    for _ in range(self.m):
        s = self.slots[i]
        if s is None: return  #@pr-none
        if s is not DELETED and s.key == key:
            self.slots[i] = DELETED; return  # όχι None  #@pr-set
        i = (i + 1) % self.m  #@pr-next,pr-end

# ΛΑΘΟΣ: ο άδειος κάδος κόβει τον δρόμο των επόμενων
def remove_wrong(self, key):  #@nr-begin
    i = self.bucket(key)  #@nr-home
    while self.slots[i] and self.slots[i].key != key:
        i = (i + 1) % self.m  #@nr-next
    self.slots[i] = None  #@nr-set,nr-none,nr-end`,
  typescript: `
// --- Αλυσίδες: κάθε κάδος είναι η αρχή μιας λίστας ---
put(key: string, value: number): void { //@cp-begin
  const b = this.bucket(key); //@cp-home
  let last: Node | null = null;
  for (let e = this.table[b]; e; e = e.next) {
    if (e.key === key) { //@cp-cmp
      e.value = value; return; //@cp-same
    }
    last = e;
  }
  const node = new Node(key, value);
  if (last) last.next = node; else this.table[b] = node; //@cp-add
} //@cp-end

get(key: string): number | null { //@cg-begin
  for (let e = this.table[this.bucket(key)]; e; e = e.next) //@cg-home
    if (e.key === key) //@cg-cmp
      return e.value; //@cg-hit
  return null; //@cg-none
} //@cg-end

remove(key: string): void { //@cr-begin
  const b = this.bucket(key); //@cr-home
  let prev: Node | null = null;
  for (let e = this.table[b]; e; prev = e, e = e.next)
    if (e.key === key) { //@cr-cmp
      if (prev) prev.next = e.next; else this.table[b] = e.next; //@cr-cut
      return;
    }
} //@cr-none,cr-end

// --- Διαδοχικοί κάδοι: ένα ζεύγος ανά κάδο ---
put(key: string, value: number): void { //@pp-begin
  let i = this.bucket(key), free = -1; //@pp-home
  for (let step = 0; step < this.m; step++, i = (i + 1) % this.m) { //@pp-next
    const s = this.slots[i];
    if (s === null) { if (free < 0) free = i; break; } //@pp-empty
    if (s === DELETED) { if (free < 0) free = i; } //@pp-tomb
    else if (s.key === key) { s.value = value; return; } //@pp-same
  }
  if (free < 0) throw new Error("γεμάτος"); //@pp-full
  this.slots[free] = { key, value }; //@pp-set
} //@pp-end

get(key: string): number | null { //@pg-begin
  let i = this.bucket(key); //@pg-home
  for (let step = 0; step < this.m; step++, i = (i + 1) % this.m) { //@pg-next
    const s = this.slots[i];
    if (s === null) return null; //@pg-none
    if (s !== DELETED && s.key === key) return s.value; //@pg-hit
  }
  return null;
} //@pg-end

remove(key: string): void { //@pr-begin
  let i = this.bucket(key); //@pr-home
  for (let step = 0; step < this.m; step++, i = (i + 1) % this.m) { //@pr-next
    const s = this.slots[i];
    if (s === null) return; //@pr-none
    if (s !== DELETED && s.key === key) {
      this.slots[i] = DELETED; return;       // όχι null //@pr-set
    }
  }
} //@pr-end

// ΛΑΘΟΣ: ο άδειος κάδος κόβει τον δρόμο των επόμενων
removeWrong(key: string): void { //@nr-begin
  let i = this.bucket(key); //@nr-home
  while (this.slots[i] && this.slots[i].key !== key)
    i = (i + 1) % this.m; //@nr-next
  this.slots[i] = null; //@nr-set
} //@nr-none,nr-end`,
  pseudocode: `
put με αλυσίδες(κλειδί, τιμή): //@cp-begin
    b ← κάδος(κλειδί) //@cp-home
    για κάθε κόμβο της αλυσίδας b:
        αν έχει το ίδιο κλειδί: //@cp-cmp
            άλλαξε την τιμή του, τέλος //@cp-same
    πρόσθεσε νέο κόμβο στο τέλος της αλυσίδας //@cp-add,cp-end

get με αλυσίδες(κλειδί): //@cg-begin
    για κάθε κόμβο της αλυσίδας κάδος(κλειδί): //@cg-home
        αν έχει το ίδιο κλειδί: //@cg-cmp
            επίστρεψε την τιμή του //@cg-hit
    επίστρεψε «δεν υπάρχει» //@cg-none,cg-end

remove με αλυσίδες(κλειδί): //@cr-begin
    b ← κάδος(κλειδί) //@cr-home
    για κάθε κόμβο της αλυσίδας b:
        αν έχει το ίδιο κλειδί: //@cr-cmp
            ο προηγούμενος δείχνει στον επόμενο //@cr-cut
    τέλος //@cr-none,cr-end

put σε διαδοχικούς κάδους(κλειδί, τιμή): //@pp-begin
    i ← κάδος(κλειδί) //@pp-home
    επανάλαβε:
        άδειος κάδος: σταμάτα //@pp-empty
        ταφόπλακα: θυμήσου τον πρώτο τέτοιο κάδο //@pp-tomb
        ίδιο κλειδί: άλλαξε την τιμή, τέλος //@pp-same
        άλλο κλειδί: i ← επόμενος, κυκλικά //@pp-next
    αν δεν βρέθηκε θέση: ο πίνακας είναι γεμάτος //@pp-full
    βάλε το ζεύγος στον πρώτο ελεύθερο //@pp-set,pp-end

get σε διαδοχικούς κάδους(κλειδί): //@pg-begin
    i ← κάδος(κλειδί) //@pg-home
    επανάλαβε:
        άδειος κάδος: επίστρεψε «δεν υπάρχει» //@pg-none
        ίδιο κλειδί: επίστρεψε την τιμή //@pg-hit
        αλλιώς: i ← επόμενος, κυκλικά //@pg-next,pg-end

remove σε διαδοχικούς κάδους(κλειδί): //@pr-begin
    i ← κάδος(κλειδί) //@pr-home
    επανάλαβε:
        άδειος κάδος: τέλος //@pr-none
        ίδιο κλειδί: βάλε ταφόπλακα, τέλος //@pr-set
        αλλιώς: i ← επόμενος, κυκλικά //@pr-next,pr-end

ΛΑΘΟΣ remove(κλειδί): //@nr-begin
    i ← κάδος(κλειδί) //@nr-home
    όσο έχει άλλο κλειδί: i ← επόμενος //@nr-next
    άδειασε τον κάδο i //@nr-set,nr-none,nr-end`,
};
