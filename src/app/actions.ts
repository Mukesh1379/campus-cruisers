
"use server";

import { initializeFirebase } from "@/firebase";
import { getAuth } from "firebase/auth";
import { redirect } from "next/navigation";

export async function logout() {
  // This needs to be compatible with a client-side call
  // so we can't rely on the admin SDK here
  const { auth } = initializeFirebase();
  if (auth) {
    await auth.signOut();
  }
  redirect("/login");
}
