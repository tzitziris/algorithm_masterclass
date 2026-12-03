import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[560px] px-6 py-20 text-center">
      <div className="font-mono text-[13px] text-muted">404</div>
      <h1 className="mt-2 text-[1.6rem] font-bold text-text">Η σελίδα δεν βρέθηκε</h1>
      <p className="mt-2 text-text-2">Ίσως το μάθημα δεν είναι ακόμη διαθέσιμο ή ο σύνδεσμος άλλαξε.</p>
      <Link href="/" className="mt-6 inline-block rounded-lg border border-border bg-surface px-4 py-2 text-[14px] hover:bg-surface-2">
        Επιστροφή στην αρχική
      </Link>
    </div>
  );
}
