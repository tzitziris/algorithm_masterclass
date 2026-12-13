import type { CodeSample } from "@/lib/code/types";

/**
 * A chained table that grows. Markers: pt-* (put), gr-* (grow with rehash),
 * gw-* (the wrong copy), gt-* (get), sp-*, st-*, sg-* (growth spread over requests).
 */
export const resizingCode: CodeSample = {
  java: `
void put(String key, int value) { //@pt-begin
    Node e = find(table, key);
    if (e != null) { e.value = value; return; } //@pt-same
    if (size + 1 > 0.75 * table.length) //@pt-check
        grow(); //@pt-grow
    append(table, bucket(key, table.length), new Node(key, value)); //@pt-store
    size++;
} //@pt-end

void grow() { //@gr-begin
    Node[] old = table;
    table = new Node[2 * old.length]; //@gr-new
    for (Node head : old)
        for (Node e = head, next; e != null; e = next) {
            next = e.next;
            e.next = null;
            append(table, bucket(e.key, table.length), e);   // νέο mod //@gr-move
        }
} // ο παλιός πίνακας δεν χρειάζεται πια //@gr-done,gr-end

// ΛΑΘΟΣ: οι θέσεις υπολογίστηκαν με το παλιό μέγεθος
void growWrong() { //@gw-begin
    table = Arrays.copyOf(table, 2 * table.length); //@gw-copy
} //@gw-end

Integer get(String key) { //@gt-begin
    Node e = table[bucket(key, table.length)]; //@gt-home
    while (e != null && !e.key.equals(key)) e = e.next;
    if (e != null) return e.value; //@gt-hit
    return null; //@gt-none
} //@gt-end

// --- Σταδιακή μεταφορά: δύο πίνακες για λίγο ---
void putSlowly(String key, int value) { //@sp-begin
    old = table;
    table = new Node[2 * old.length];        // καμία μεταφορά εδώ //@sp-new
    append(table, bucket(key, table.length), new Node(key, value)); //@sp-store
} //@sp-end

void moveOneBucket() { //@st-begin
    if (old == null) return;
    while (cursor < old.length && old[cursor] == null) cursor++;
    if (cursor < old.length) moveAll(old, cursor++, table); //@st-move
    if (isEmpty(old)) { old = null; cursor = 0; } //@st-done
} //@st-end

Integer getSlowly(String key) { //@sg-begin
    moveOneBucket();                         // ένα μικρό κομμάτι δουλειάς
    if (old != null) {
        Node e = find(old, key); //@sg-old
        if (e != null) return e.value; //@sg-hit
    }
    Node e = find(table, key); //@sg-new
    return e == null ? null : e.value; //@sg-none
} //@sg-end`,
  python: `
def put(self, key, value):  #@pt-begin
    e = self.find(self.table, key)
    if e: e.value = value; return  #@pt-same
    if self.size + 1 > 0.75 * len(self.table):  #@pt-check
        self.grow()  #@pt-grow
    self.table[bucket(key, len(self.table))].append(Entry(key, value))  #@pt-store
    self.size += 1  #@pt-end

def grow(self):  #@gr-begin
    old = self.table
    self.table = [[] for _ in range(2 * len(old))]  #@gr-new
    for chain in old:
        for e in chain:
            self.table[bucket(e.key, len(self.table))].append(e)  # νέο mod  #@gr-move
    # ο παλιός πίνακας δεν χρειάζεται πια  #@gr-done,gr-end

# ΛΑΘΟΣ: οι θέσεις υπολογίστηκαν με το παλιό μέγεθος
def grow_wrong(self):  #@gw-begin
    self.table = self.table + [[] for _ in self.table]  #@gw-copy,gw-end

def get(self, key):  #@gt-begin
    chain = self.table[bucket(key, len(self.table))]  #@gt-home
    for e in chain:
        if e.key == key: return e.value  #@gt-hit
    return None  #@gt-none,gt-end

# --- Σταδιακή μεταφορά: δύο πίνακες για λίγο ---
def put_slowly(self, key, value):  #@sp-begin
    self.old = self.table
    self.table = [[] for _ in range(2 * len(self.old))]  # καμία μεταφορά εδώ  #@sp-new
    self.table[bucket(key, len(self.table))].append(Entry(key, value))  #@sp-store,sp-end

def move_one_bucket(self):  #@st-begin
    if self.old is None: return
    b = next(i for i, chain in enumerate(self.old) if chain)
    for e in self.old[b]:
        self.table[bucket(e.key, len(self.table))].append(e)  #@st-move
    self.old[b] = []
    if not any(self.old): self.old = None  #@st-done,st-end

def get_slowly(self, key):  #@sg-begin
    self.move_one_bucket()  # ένα μικρό κομμάτι δουλειάς
    if self.old is not None:
        e = self.find(self.old, key)  #@sg-old
        if e: return e.value  #@sg-hit
    e = self.find(self.table, key)  #@sg-new
    return e.value if e else None  #@sg-none,sg-end`,
  typescript: `
put(key: string, value: number): void { //@pt-begin
  const e = this.find(this.table, key);
  if (e) { e.value = value; return; } //@pt-same
  if (this.size + 1 > 0.75 * this.table.length) //@pt-check
    this.grow(); //@pt-grow
  this.table[bucket(key, this.table.length)].push({ key, value }); //@pt-store
  this.size++;
} //@pt-end

grow(): void { //@gr-begin
  const old = this.table;
  this.table = Array.from({ length: 2 * old.length }, () => []); //@gr-new
  for (const chain of old)
    for (const e of chain)
      this.table[bucket(e.key, this.table.length)].push(e);   // νέο mod //@gr-move
} // ο παλιός πίνακας δεν χρειάζεται πια //@gr-done,gr-end

// ΛΑΘΟΣ: οι θέσεις υπολογίστηκαν με το παλιό μέγεθος
growWrong(): void { //@gw-begin
  this.table = [...this.table, ...this.table.map(() => [])]; //@gw-copy
} //@gw-end

get(key: string): number | null { //@gt-begin
  const chain = this.table[bucket(key, this.table.length)]; //@gt-home
  const e = chain.find((x) => x.key === key);
  if (e) return e.value; //@gt-hit
  return null; //@gt-none
} //@gt-end

// --- Σταδιακή μεταφορά: δύο πίνακες για λίγο ---
putSlowly(key: string, value: number): void { //@sp-begin
  this.old = this.table;
  this.table = Array.from({ length: 2 * this.old.length }, () => []);   // καμία μεταφορά εδώ //@sp-new
  this.table[bucket(key, this.table.length)].push({ key, value }); //@sp-store
} //@sp-end

moveOneBucket(): void { //@st-begin
  if (!this.old) return;
  const b = this.old.findIndex((chain) => chain.length > 0);
  for (const e of this.old[b])
    this.table[bucket(e.key, this.table.length)].push(e); //@st-move
  this.old[b] = [];
  if (this.old.every((chain) => !chain.length)) this.old = null; //@st-done
} //@st-end

getSlowly(key: string): number | null { //@sg-begin
  this.moveOneBucket();                      // ένα μικρό κομμάτι δουλειάς
  if (this.old) {
    const e = this.find(this.old, key); //@sg-old
    if (e) return e.value; //@sg-hit
  }
  const e = this.find(this.table, key); //@sg-new
  return e ? e.value : null; //@sg-none
} //@sg-end`,
  pseudocode: `
put(κλειδί, τιμή): //@pt-begin
    αν το κλειδί υπάρχει: άλλαξε την τιμή, τέλος //@pt-same
    αν (κλειδιά + 1) > 0,75 · κάδοι: //@pt-check
        μεγάλωσε() //@pt-grow
    βάλε το στον κάδο hash(κλειδί) mod κάδοι //@pt-store,pt-end

μεγάλωσε(): //@gr-begin
    νέος πίνακας με διπλάσιους κάδους //@gr-new
    για κάθε κλειδί του παλιού:
        βάλε το στον κάδο hash(κλειδί) mod νέο πλήθος //@gr-move
    άφησε τον παλιό πίνακα //@gr-done,gr-end

ΛΑΘΟΣ μεγάλωσε(): //@gw-begin
    αντίγραψε κάθε κάδο στην ίδια θέση //@gw-copy,gw-end

get(κλειδί): //@gt-begin
    άνοιξε τον κάδο hash(κλειδί) mod κάδοι //@gt-home
    αν είναι εκεί: επίστρεψε την τιμή //@gt-hit
    αλλιώς «δεν υπάρχει» //@gt-none,gt-end

σταδιακό put(κλειδί, τιμή): //@sp-begin
    νέος πίνακας, χωρίς μεταφορά //@sp-new
    βάλε μόνο το νέο κλειδί εκεί //@sp-store,sp-end

μετέφερε έναν κάδο(): //@st-begin
    πάρε τον επόμενο μη άδειο κάδο του παλιού, βάλε τα κλειδιά του στον νέο //@st-move
    αν άδειασε ο παλιός: άφησέ τον //@st-done,st-end

σταδιακό get(κλειδί): //@sg-begin
    μετέφερε έναν κάδο
    ψάξε στον παλιό πίνακα //@sg-old
    αν βρέθηκε: τέλος //@sg-hit
    ψάξε στον νέο πίνακα //@sg-new
    αλλιώς «δεν υπάρχει» //@sg-none,sg-end`,
};
