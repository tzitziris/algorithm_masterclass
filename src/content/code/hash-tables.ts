import type { CodeSample } from "@/lib/code/types";

/**
 * A hash table with one slot per bucket. Markers: hs-* (hash), bk-* (bucket),
 * pt-* (put), gt-* (get), rm-* (remove), ls-* (search in a list),
 * ln-*, fi-*, su-* (weak hash functions).
 */
export const hashTablesCode: CodeSample = {
  java: `
int hash(String key) { //@hs-begin
    int h = 0; //@hs-init
    for (int i = 0; i < key.length(); i++)
        h = 31 * h + key.charAt(i);          // όπως η String.hashCode //@hs-loop
    return h; //@hs-ret
} //@hs-end

int bucket(String key) { //@bk-begin
    return Math.floorMod(hash(key), buckets.length);  // πάντα 0 … m − 1 //@bk-mod
} //@bk-end

void put(String key, int value) { //@pt-begin
    int b = bucket(key);
    Entry e = buckets[b]; //@pt-look
    if (e != null && !e.key.equals(key)) //@pt-cmp
        throw new IllegalStateException("σύγκρουση"); //@pt-clash
    buckets[b] = new Entry(key, value);      // νέο κλειδί ή νέα τιμή //@pt-set
} //@pt-end

Integer get(String key) { //@gt-begin
    Entry e = buckets[bucket(key)]; //@gt-look
    if (e != null && e.key.equals(key)) //@gt-cmp
        return e.value; //@gt-hit
    return null; //@gt-none
} //@gt-end

void remove(String key) { //@rm-begin
    int b = bucket(key);
    Entry e = buckets[b]; //@rm-look
    if (e != null && e.key.equals(key)) //@rm-cmp
        buckets[b] = null; //@rm-set
} //@rm-none,rm-end

// Χωρίς hash: ψάξιμο σε λίστα
Integer find(List<Entry> list, String key) { //@ls-begin
    for (Entry e : list)
        if (e.key.equals(key)) //@ls-cmp
            return e.value; //@ls-hit
    return null; //@ls-none
} //@ls-end

// Έγκυρες αλλά κακές hash functions
int byLength(String key) { return key.length(); } //@ln-begin,ln-end
int byFirst(String key)  { return key.charAt(0); } //@fi-begin,fi-end
int bySum(String key)    { return key.chars().sum(); } //@su-begin,su-end`,
  python: `
def hash_of(key):  #@hs-begin
    h = 0  #@hs-init
    for ch in key:
        h = (31 * h + ord(ch)) & 0xFFFFFFFF  # 32 bit, χωρίς πρόσημο  #@hs-loop
    return h  #@hs-ret,hs-end

def bucket(self, key):  #@bk-begin
    return hash_of(key) % len(self.buckets)  # πάντα 0 … m − 1  #@bk-mod,bk-end

def put(self, key, value):  #@pt-begin
    b = self.bucket(key)
    e = self.buckets[b]  #@pt-look
    if e is not None and e[0] != key:  #@pt-cmp
        raise RuntimeError("σύγκρουση")  #@pt-clash
    self.buckets[b] = (key, value)  # νέο κλειδί ή νέα τιμή  #@pt-set,pt-end

def get(self, key):  #@gt-begin
    e = self.buckets[self.bucket(key)]  #@gt-look
    if e is not None and e[0] == key:  #@gt-cmp
        return e[1]  #@gt-hit
    return None  #@gt-none,gt-end

def remove(self, key):  #@rm-begin
    b = self.bucket(key)
    e = self.buckets[b]  #@rm-look
    if e is not None and e[0] == key:  #@rm-cmp
        self.buckets[b] = None  #@rm-set
    return  #@rm-none,rm-end

# Χωρίς hash: ψάξιμο σε λίστα
def find(entries, key):  #@ls-begin
    for k, value in entries:
        if k == key:  #@ls-cmp
            return value  #@ls-hit
    return None  #@ls-none,ls-end

# Έγκυρες αλλά κακές hash functions
by_length = len  #@ln-begin,ln-end
by_first = lambda key: ord(key[0])  #@fi-begin,fi-end
by_sum = lambda key: sum(map(ord, key))  #@su-begin,su-end`,
  typescript: `
function hash(key: string): number { //@hs-begin
  let h = 0; //@hs-init
  for (let i = 0; i < key.length; i++)
    h = (Math.imul(31, h) + key.charCodeAt(i)) | 0;   // 32 bit, όπως στη Java //@hs-loop
  return h; //@hs-ret
} //@hs-end

bucket(key: string): number { //@bk-begin
  const m = this.buckets.length;
  return ((hash(key) % m) + m) % m;          // πάντα 0 … m − 1 //@bk-mod
} //@bk-end

put(key: string, value: number): void { //@pt-begin
  const b = this.bucket(key);
  const e = this.buckets[b]; //@pt-look
  if (e && e.key !== key) //@pt-cmp
    throw new Error("σύγκρουση"); //@pt-clash
  this.buckets[b] = { key, value };          // νέο κλειδί ή νέα τιμή //@pt-set
} //@pt-end

get(key: string): number | null { //@gt-begin
  const e = this.buckets[this.bucket(key)]; //@gt-look
  if (e && e.key === key) //@gt-cmp
    return e.value; //@gt-hit
  return null; //@gt-none
} //@gt-end

remove(key: string): void { //@rm-begin
  const b = this.bucket(key);
  const e = this.buckets[b]; //@rm-look
  if (e && e.key === key) //@rm-cmp
    this.buckets[b] = null; //@rm-set
} //@rm-none,rm-end

// Χωρίς hash: ψάξιμο σε λίστα
function find(list: Entry[], key: string): number | null { //@ls-begin
  for (const e of list)
    if (e.key === key) //@ls-cmp
      return e.value; //@ls-hit
  return null; //@ls-none
} //@ls-end

// Έγκυρες αλλά κακές hash functions
const byLength = (key: string) => key.length; //@ln-begin,ln-end
const byFirst = (key: string) => key.charCodeAt(0); //@fi-begin,fi-end
const bySum = (key: string) => [...key].reduce((s, c) => s + c.charCodeAt(0), 0); //@su-begin,su-end`,
  pseudocode: `
hash(κλειδί): //@hs-begin
    h ← 0 //@hs-init
    για κάθε γράμμα: h ← 31 · h + κωδικός //@hs-loop
    επίστρεψε h //@hs-ret,hs-end

κάδος(κλειδί): //@bk-begin
    επίστρεψε hash(κλειδί) mod m //@bk-mod,bk-end

put(κλειδί, τιμή): //@pt-begin
    e ← κάδοι[κάδος(κλειδί)] //@pt-look
    αν το e έχει άλλο κλειδί: //@pt-cmp
        σύγκρουση (επόμενο μάθημα) //@pt-clash
    κάδοι[κάδος(κλειδί)] ← (κλειδί, τιμή) //@pt-set,pt-end

get(κλειδί): //@gt-begin
    e ← κάδοι[κάδος(κλειδί)] //@gt-look
    αν το e έχει το ίδιο κλειδί: //@gt-cmp
        επίστρεψε την τιμή του //@gt-hit
    επίστρεψε «δεν υπάρχει» //@gt-none,gt-end

remove(κλειδί): //@rm-begin
    e ← κάδοι[κάδος(κλειδί)] //@rm-look
    αν το e έχει το ίδιο κλειδί: //@rm-cmp
        άδειασε τον κάδο //@rm-set
    τέλος //@rm-none,rm-end

ψάξιμο_σε_λίστα(κλειδί): //@ls-begin
    για κάθε στοιχείο e:
        αν το e έχει το ίδιο κλειδί: //@ls-cmp
            επίστρεψε την τιμή του //@ls-hit
    επίστρεψε «δεν υπάρχει» //@ls-none,ls-end

κακά hash: //@ln-begin
    πλήθος γραμμάτων //@ln-end
    κωδικός πρώτου γράμματος //@fi-begin,fi-end
    άθροισμα κωδικών //@su-begin,su-end`,
};
