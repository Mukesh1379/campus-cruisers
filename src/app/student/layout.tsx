
'use client';

import { AppHeader } from "@/components/app-header";
import { useUser, useFirestore, useDoc, useMemoFirebase } from "@/firebase";
import { doc } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";

function StudentPageSkeleton() {
    return (
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="animate-pulse">
                <div className="h-8 w-1/2 bg-muted rounded mb-2"></div>
                <div className="h-4 w-3/4 bg-muted rounded mb-6"></div>
                <div className="h-96 bg-muted rounded-lg"></div>
            </div>
        </div>
    )
}

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const userDocRef = useMemoFirebase(
    () => (user ? doc(firestore, "users", user.uid) : null),
    [firestore, user?.uid]
  );
  const { data: studentData, isLoading: isStudentDataLoading } = useDoc(userDocRef);
  
  const isLoading = isUserLoading || isStudentDataLoading;

  useEffect(() => {
    if (!isLoading) {
        if (!user || (studentData && studentData.userType !== 'student')) {
            router.replace('/login');
        }
    }
  }, [isLoading, user, studentData, router]);


  const userRole = useMemo(() => ({
    name: studentData?.name || "",
    role: "Student" as const
  }), [studentData]);

  if (!isLoading && (!user || (studentData && studentData.userType !== 'student'))) {
    return (
       <div className="min-h-screen flex flex-col">
          <AppHeader user={{name: '', role: 'Student'}} />
          <main className="flex-grow">
            <StudentPageSkeleton />
          </main>
      </div>
    )
  }

  return (
      <div className="min-h-screen flex flex-col">
        <AppHeader user={isLoading ? { name: "Loading...", role: "Student"} : userRole} />
        <main className="flex-grow">
          {children}
        </main>
      </div>
  );
}
