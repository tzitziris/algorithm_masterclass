import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[560px] px-6 py-20 text-center">
      <div className="text-muted font-mono text-[13px]">404</div>
      <h1 className="text-text mt-2 text-[1.6rem] font-bold">Η σελίδα δεν βρέθηκε</h1>
      <p className="text-text-2 mt-2">
        Ίσως το μάθημα δεν είναι ακόμη διαθέσιμο ή ο σύνδεσμος άλλαξε.
      </p>
      <Link
        href="/"
        className="border-border bg-surface hover:bg-surface-2 mt-6 inline-block rounded-lg border px-4 py-2 text-[14px]"
      >
        Επιστροφή στην αρχική
      </Link>
    </div>
  );
}
