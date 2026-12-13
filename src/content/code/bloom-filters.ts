import type { CodeSample } from "@/lib/code/types";

/**
 * Markers: ad-* (add), mc-* (mightContain), tk-* (the service in front of the
 * store), dr-* (the same service without a filter), rm-* (the wrong removal),
 * ix-* (bit of a key).
 */
export const bloomCode: CodeSample = {
  java: `
void add(String key) { //@ad-begin
    for (int i = 0; i < k; i++)
        bits[index(key, i)] = true; //@ad-set
} //@ad-end

boolean mightContain(String key) { //@mc-begin
    for (int i = 0; i < k; i++)
        if (!bits[index(key, i)]) //@mc-bit
            return false;   // σίγουρα όχι //@mc-no
    return true;            // ίσως //@mc-maybe
} //@mc-end

boolean isTaken(String name) { //@tk-begin
    if (!filter.mightContain(name))
        return false;                      // χωρίς ερώτηση στη βάση //@tk-skip
    boolean taken = db.exists(name);       // αργό //@tk-db
    return taken; //@tk-hit,tk-none
} //@tk-end

boolean isTakenSlow(String name) {   // χωρίς φίλτρο //@dr-begin
    boolean taken = db.exists(name);       // αργό, κάθε φορά //@dr-db
    return taken; //@dr-hit,dr-none
} //@dr-end

// ΛΑΘΟΣ: τα bit μπορεί να ανήκουν και σε άλλα κλειδιά
void removeWrong(String key) { //@rm-begin
    for (int i = 0; i < k; i++)
        bits[index(key, i)] = false; //@rm-clear
} //@rm-end

// k θέσεις από δύο μόνο hash
int index(String key, int i) { //@ix-begin
    int a = key.hashCode();
    int b = fnv(key) | 1;                  // περιττός, ποτέ 0
    return Math.floorMod(a + i * b, bits.length); //@ix-mod
} //@ix-end`,
  python: `
def add(self, key):  #@ad-begin
    for i in range(self.k):
        self.bits[self.index(key, i)] = True  #@ad-set,ad-end

def might_contain(self, key):  #@mc-begin
    for i in range(self.k):
        if not self.bits[self.index(key, i)]:  #@mc-bit
            return False  # σίγουρα όχι  #@mc-no
    return True  # ίσως  #@mc-maybe,mc-end

def is_taken(name):  #@tk-begin
    if not bloom.might_contain(name):
        return False  # χωρίς ερώτηση στη βάση  #@tk-skip
    taken = db.exists(name)  # αργό  #@tk-db
    return taken  #@tk-hit,tk-none,tk-end

def is_taken_slow(name):  # χωρίς φίλτρο  #@dr-begin
    taken = db.exists(name)  # αργό, κάθε φορά  #@dr-db
    return taken  #@dr-hit,dr-none,dr-end

# ΛΑΘΟΣ: τα bit μπορεί να ανήκουν και σε άλλα κλειδιά
def remove_wrong(self, key):  #@rm-begin
    for i in range(self.k):
        self.bits[self.index(key, i)] = False  #@rm-clear,rm-end

# k θέσεις από δύο μόνο hash
def index(self, key, i):  #@ix-begin
    a = poly_hash(key)  # το hash() της Python αλλάζει σε κάθε εκτέλεση
    b = fnv(key) | 1  # περιττός, ποτέ 0
    return (a + i * b) % len(self.bits)  #@ix-mod,ix-end`,
  typescript: `
add(key: string): void { //@ad-begin
  for (let i = 0; i < this.k; i++)
    this.bits[this.index(key, i)] = true; //@ad-set
} //@ad-end

mightContain(key: string): boolean { //@mc-begin
  for (let i = 0; i < this.k; i++)
    if (!this.bits[this.index(key, i)]) //@mc-bit
      return false;   // σίγουρα όχι //@mc-no
  return true;        // ίσως //@mc-maybe
} //@mc-end

async function isTaken(name: string): Promise<boolean> { //@tk-begin
  if (!filter.mightContain(name))
    return false;                        // χωρίς ερώτηση στη βάση //@tk-skip
  const taken = await db.exists(name);   // αργό //@tk-db
  return taken; //@tk-hit,tk-none
} //@tk-end

async function isTakenSlow(name: string): Promise<boolean> {   // χωρίς φίλτρο //@dr-begin
  const taken = await db.exists(name);   // αργό, κάθε φορά //@dr-db
  return taken; //@dr-hit,dr-none
} //@dr-end

// ΛΑΘΟΣ: τα bit μπορεί να ανήκουν και σε άλλα κλειδιά
removeWrong(key: string): void { //@rm-begin
  for (let i = 0; i < this.k; i++)
    this.bits[this.index(key, i)] = false; //@rm-clear
} //@rm-end

// k θέσεις από δύο μόνο hash
index(key: string, i: number): number { //@ix-begin
  const a = hash(key);
  const b = fnv(key) | 1;                // περιττός, ποτέ 0
  return floorMod((a + Math.imul(i, b)) | 0, this.bits.length); //@ix-mod
} //@ix-end`,
  pseudocode: `
πρόσθεσε(κλειδί): //@ad-begin
    για κάθε hash function h:
        bits[h(κλειδί)] ← 1 //@ad-set,ad-end

ίσως_υπάρχει(κλειδί): //@mc-begin
    για κάθε hash function h:
        αν bits[h(κλειδί)] = 0: //@mc-bit
            επίστρεψε όχι (σίγουρο) //@mc-no
    επίστρεψε ίσως //@mc-maybe,mc-end

πιασμένο(όνομα): //@tk-begin
    αν το φίλτρο λέει όχι: τέλος, χωρίς βάση //@tk-skip
    ρώτησε τη βάση (αργό) //@tk-db
    επίστρεψε ό,τι είπε η βάση //@tk-hit,tk-none,tk-end

πιασμένο_χωρίς_φίλτρο(όνομα): //@dr-begin
    ρώτησε τη βάση (αργό, κάθε φορά) //@dr-db
    επίστρεψε ό,τι είπε η βάση //@dr-hit,dr-none,dr-end

ΛΑΘΟΣ αφαίρεσε(κλειδί): //@rm-begin
    για κάθε hash function h:
        bits[h(κλειδί)] ← 0 //@rm-clear,rm-end

θέση(κλειδί, i): //@ix-begin
    a, b ← δύο ανεξάρτητα hash του κλειδιού
    επίστρεψε (a + i · b) mod m //@ix-mod,ix-end`,
};
