import { notFound } from 'next/navigation';

/** Any other address below /system: told inside the frame, by not-found.tsx beside this folder. */
export default function Missing() {
  notFound();
}
