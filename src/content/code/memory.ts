import type { CodeSample } from "@/lib/code/types";

/**
 * The Memory & Pointers program, one instruction per line. Markers L0…L10
 * match the instruction index in lib/algorithms/memory/machine.ts
 * (lessonProgram), so every micro-step highlights its line in all languages.
 * `head` marks the first line (the code panel dims what has not run yet).
 */
export const memoryProgramCode: CodeSample = {
  pseudocode: `
// κάθε γραμμή = μία εντολή του διαγράμματος //@head
x ← 42 //@L0
p ← διεύθυνση του x //@L1
v ← τιμή στη διεύθυνση p          // 42 //@L2
τιμή στη διεύθυνση p ← 7          // τώρα x = 7 //@L3
q ← p //@L4
p ← null //@L5
a ← νέος πίνακας [5, 8, 1, 9] //@L6
w ← a[i]                          // διεύθυνση a + i·4 //@L7
b ← a //@L8
b[0] ← 99                         // και a[0] = 99 //@L9
z ← τιμή στη διεύθυνση p          // p = null → σφάλμα //@L10`,
  java: `
// Η Java δεν έχει &x για int: κάθε «κελί» είναι εδώ ένας int[1], //@head
// ώστε μια αναφορά να δείχνει σε αυτό όπως ο δείκτης του διαγράμματος.
int[] x = {42};          // x ← 42 //@L0
int[] p = x;             // p κρατά τη διεύθυνση του κελιού //@L1
int v = p[0];            // ακολουθούμε τον p → 42 //@L2
p[0] = 7;                // γράφουμε μέσω p: τώρα x[0] == 7 //@L3
int[] q = p;             // αντίγραφο διεύθυνσης (aliasing) //@L4
p = null;                // ο p δεν δείχνει πουθενά //@L5
int[] a = {5, 8, 1, 9};  // 4 συνεχόμενα κελιά //@L6
int w = a[i];            // αρχή + i·4: O(1)· i = 4 → ArrayIndexOutOfBounds //@L7
int[] b = a;             // δεύτερη αναφορά, ίδιος πίνακας //@L8
b[0] = 99;               // και το a[0] γίνεται 99 //@L9
int z = p[0];            // NullPointerException //@L10`,
  python: `
# Κάθε «κελί» είναι μια λίστα ενός στοιχείου, ώστε να υπάρχει αναφορά σε αυτό. #@head
x = [42]                 # x ← 42 #@L0
p = x                    # p αναφέρεται στο ίδιο αντικείμενο #@L1
v = p[0]                 # 42 #@L2
p[0] = 7                 # τώρα x[0] == 7 #@L3
q = p                    # αντίγραφο αναφοράς (aliasing) #@L4
p = None                 # ο p δεν δείχνει πουθενά #@L5
a = [5, 8, 1, 9]         # μία λίστα, συνεχόμενες αναφορές #@L6
w = a[i]                 # O(1)· i = 4 → IndexError #@L7
b = a                    # ίδια λίστα #@L8
b[0] = 99                # και a[0] == 99 #@L9
z = p[0]                 # TypeError: 'NoneType' object is not subscriptable #@L10`,
  typescript: `
// Κάθε «κελί» είναι ένας πίνακας ενός στοιχείου, ώστε να υπάρχει αναφορά σε αυτό. //@head
let x: number[] = [42];        // x ← 42 //@L0
let p: number[] | null = x;    // p αναφέρεται στον ίδιο πίνακα //@L1
let v = p[0];                  // 42 //@L2
p[0] = 7;                      // τώρα x[0] === 7 //@L3
const q = p;                   // αντίγραφο αναφοράς (aliasing) //@L4
p = null;                      // ο p δεν δείχνει πουθενά //@L5
const a = [5, 8, 1, 9];        // συνεχόμενα στοιχεία //@L6
const w = a[i];                // O(1)· i = 4 → undefined (χωρίς σφάλμα!) //@L7
const b = a;                   // ίδιος πίνακας //@L8
b[0] = 99;                     // και a[0] === 99 //@L9
const z = p![0];               // TypeError: Cannot read properties of null //@L10`,
};

/** Java: references to objects, aliasing and defensive copies (theory tab). */
export const javaReferencesCode: CodeSample = {
  java: `
import java.util.ArrayList;
import java.util.List;

List<String> names = new ArrayList<>(List.of("Άννα", "Βασίλης"));
List<String> alias = names;              // ίδια λίστα, δύο αναφορές
alias.add("Γιώργος");
System.out.println(names.size());        // 3: η αλλαγή φαίνεται και από το names

List<String> copy = new ArrayList<>(names);   // νέα λίστα (shallow copy)
copy.add("Δήμητρα");
System.out.println(names.size());        // 3: το names δεν επηρεάστηκε

String a = new String("hi");
String b = new String("hi");
System.out.println(a == b);              // false: διαφορετικά αντικείμενα (διευθύνσεις)
System.out.println(a.equals(b));         // true: ίδιο περιεχόμενο`,
  python: `
names = ["Άννα", "Βασίλης"]
alias = names                 # ίδια λίστα
alias.append("Γιώργος")
print(len(names))             # 3

copy = list(names)            # νέα λίστα (shallow copy)
copy.append("Δήμητρα")
print(len(names))             # 3

a = [1, 2]
b = [1, 2]
print(a is b)                 # False: διαφορετικά αντικείμενα
print(a == b)                 # True: ίδιο περιεχόμενο`,
  typescript: `
const names = ["Άννα", "Βασίλης"];
const alias = names;             // ίδιος πίνακας
alias.push("Γιώργος");
console.log(names.length);       // 3

const copy = [...names];         // νέος πίνακας (shallow copy)
copy.push("Δήμητρα");
console.log(names.length);       // 3

const a = { v: 1 };
const b = { v: 1 };
console.log(a === b);            // false: διαφορετικά αντικείμενα`,
};

/** Java passes references by value (theory + interview). */
export const passByValueCode: CodeSample = {
  java: `
static void reassign(int[] arr) {
    arr = new int[]{0, 0, 0};   // αλλάζει μόνο το τοπικό αντίγραφο της αναφοράς
}

static void mutate(int[] arr) {
    arr[0] = 99;                // γράφει στον ίδιο πίνακα με τον καλούντα
}

int[] data = {1, 2, 3};
reassign(data);
System.out.println(data[0]);    // 1
mutate(data);
System.out.println(data[0]);    // 99`,
  python: `
def reassign(arr):
    arr = [0, 0, 0]      # νέα τοπική αναφορά

def mutate(arr):
    arr[0] = 99          # ίδιο αντικείμενο με τον καλούντα

data = [1, 2, 3]
reassign(data)
print(data[0])           # 1
mutate(data)
print(data[0])           # 99`,
  typescript: `
function reassign(arr: number[]) {
  arr = [0, 0, 0];       // νέα τοπική αναφορά
}

function mutate(arr: number[]) {
  arr[0] = 99;           // ίδιος πίνακας με τον καλούντα
}

const data = [1, 2, 3];
reassign(data);
console.log(data[0]);    // 1
mutate(data);
console.log(data[0]);    // 99`,
};
