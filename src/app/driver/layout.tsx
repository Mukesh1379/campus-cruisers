
'use client';

import { AppHeader } from "@/components/app-header";
import { useUser, useFirestore, useDoc, useMemoFirebase } from "@/firebase";
import { doc } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";

function DriverPageSkeleton() {
    return (
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="animate-pulse">
                <div className="h-8 w-1/2 bg-muted rounded mb-2"></div>
                <div className="h-4 w-3/4 bg-muted rounded mb-6"></div>
                <div className="h-64 bg-muted rounded-lg"></div>
            </div>
        </div>
    )
}


export default function DriverLayout({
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
  const { data: driverData, isLoading: isDriverDataLoading } = useDoc(userDocRef);

  const isLoading = isUserLoading || isDriverDataLoading;

  useEffect(() => {
    if (!isLoading) {
        if (!user || (driverData && driverData.userType !== 'driver')) {
            router.replace('/login');
        }
    }
  }, [isLoading, user, driverData, router]);

  const userRole = useMemo(() => ({
    name: driverData?.name || "",
    role: "Driver" as const
  }), [driverData]);

  if (!isLoading && (!user || (driverData && driverData.userType !== 'driver'))) {
    return (
       <div className="min-h-screen flex flex-col">
          <AppHeader user={{name: '', role: 'Driver'}} />
          <main className="flex-grow">
            <DriverPageSkeleton />
          </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col">
        <AppHeader user={isLoading ? { name: "Loading...", role: "Driver"} : userRole} />
        <main className="flex-grow">
            {children}
        </main>
    </div>
  );
}
