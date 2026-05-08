
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Logo } from "@/components/icons";
import { AdminNav } from "./_components/admin-nav";
import { LogOut } from "lucide-react";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminStore } from "@/lib/store";
import { initializeFirebase, useAuth, useUser } from "@/firebase";
import { collection, getDocs, query } from "firebase/firestore";
import { Driver, Feedback, Route, Student } from "@/lib/data";

function AdminSkeleton() {
    return (
        <div className="flex min-h-screen bg-background">
            <div className="hidden md:block w-64 p-4 border-r">
                <Skeleton className="h-10 w-40 mb-8" />
                <div className="space-y-2">
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-8 w-full" />
                </div>
            </div>
            <main className="flex-1 p-4 sm:p-6 lg:p-8">
                <Skeleton className="h-12 w-1/2 mb-6" />
                <Skeleton className="h-64 w-full" />
            </main>
        </div>
    );
}

const ADMIN_EMAIL = 'admin@cruiser.com';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const { setState } = useAdminStore();

  useEffect(() => {
    if (!isUserLoading) {
      if (!user || user.email !== ADMIN_EMAIL) {
        router.replace('/login');
      } else {
        setIsAuthorized(true);
      }
    }
  }, [user, isUserLoading, router]);
  
  useEffect(() => {
    if (!isAuthorized) return;

    const fetchData = async () => {
        const { firestore } = initializeFirebase();
        if (!firestore) {
            console.error("Firestore not initialized");
            setIsLoading(false);
            return;
        }

        try {
            const [routesSnap, usersSnap, feedbacksSnap] = await Promise.all([
                getDocs(collection(firestore, 'bus_routes')),
                getDocs(collection(firestore, 'users')),
                getDocs(collection(firestore, 'feedback'))
            ]);

            const routes = routesSnap.docs.map(doc => ({ ...doc.data(), id: doc.id } as Route));
            
            const drivers: Driver[] = [];
            const students: Student[] = [];
            usersSnap.forEach(doc => {
                const userData = doc.data();
                if (userData.userType === 'driver') {
                    drivers.push({ ...userData, id: doc.id } as Driver);
                } else if (userData.userType === 'student') {
                    students.push({ ...userData, id: doc.id } as Student);
                }
            });

            const studentMap = new Map(students.map(s => [s.id, s]));

            const feedbacks = feedbacksSnap.docs.map(doc => {
                const feedbackData = doc.data();
                const student = studentMap.get(feedbackData.studentId);
                return {
                    id: doc.id,
                    message: feedbackData.message,
                    timestamp: feedbackData.timestamp,
                    isRead: feedbackData.isRead || false,
                    studentName: student?.name || 'Unknown Student',
                    studentEmail: student?.email || 'N/A'
                } as Feedback
            });
            
            setState({ routes, drivers, students, feedbacks });

        } catch (error) {
            console.error("Error fetching data:", error);
        } finally {
            setIsLoading(false);
        }
    };
    
    fetchData();

  }, [isAuthorized, setState]);


  if (isUserLoading || !isAuthorized || isLoading) {
    return <AdminSkeleton />;
  }

  const handleLogout = async () => {
    if(auth) {
      await auth.signOut();
    }
    router.replace('/login');
  };

  return (
      <SidebarProvider>
        <div className="flex min-h-screen bg-background">
          <Sidebar>
            <SidebarHeader className="p-4">
              <Link href="/admin" className="flex items-center gap-2">
                <Logo className="h-8 w-8 text-primary" />
                <span className="font-bold text-lg font-headline text-primary">
                  Campus Cruiser
                </span>
              </Link>
            </SidebarHeader>
            <SidebarContent>
              <AdminNav />
            </SidebarContent>
            <SidebarFooter className="p-4">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="justify-start gap-2 w-full px-2">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src="https://avatar.vercel.sh/admin.png" alt="Admin" />
                      <AvatarFallback>A</AvatarFallback>
                    </Avatar>
                    <div className="text-left">
                      <p className="text-sm font-medium leading-none">Admin User</p>
                      <p className="text-xs leading-none text-muted-foreground">Administrator</p>
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56 mb-2" align="end">
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">Admin User</p>
                      <p className="text-xs leading-none text-muted-foreground">
                        admin@cruiser.com
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                      <button onClick={handleLogout} className="w-full">
                        <LogOut className="mr-2 h-4 w-4" />
                        <span>Log out</span>
                      </button>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarFooter>
          </Sidebar>
          <main className="flex-1 p-4 sm:p-6 lg:p-8">
              {children}
          </main>
        </div>
      </SidebarProvider>
  );
}
