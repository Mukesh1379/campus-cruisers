'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { useState, useEffect } from 'react';
import { getDoc, doc } from 'firebase/firestore';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import { Logo } from '@/components/icons';
import { useFirebase } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';

const formSchema = z.object({
  email: z.string().email({
    message: 'Please enter a valid email.',
  }),
  password: z.string().min(1, {
    message: 'Password is required.',
  }),
});

const ADMIN_EMAIL = 'admin@cruiser.com';

function StaffLoginForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { auth, firestore } = useFirebase();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const handleUserLogin = async (userId: string) => {
    if (!firestore) return;

    const userDocRef = doc(firestore, 'users', userId);
    const userDoc = await getDoc(userDocRef);
    if (userDoc.exists()) {
        const userRole = userDoc.data().userType;
        if (userRole === 'student') {
            toast({ 
                variant: 'destructive', 
                title: 'Wrong Portal', 
                description: 'Please use the Student Login portal.' 
            });
            await auth?.signOut();
            return;
        }
        toast({
            title: 'Login Successful',
            description: `Welcome back! Redirecting to ${userRole} dashboard.`,
        });
        router.push(`/${userRole}`);
    } else {
        toast({ 
            variant: 'destructive', 
            title: 'Login Failed', 
            description: 'Staff profile not found.' 
        });
        await auth?.signOut();
    }
  }


  async function onSubmit(data: z.infer<typeof formSchema>) {
    setIsSubmitting(true);

    if (!auth || !firestore) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Firebase not initialized.',
      });
      setIsSubmitting(false);
      return;
    }

    // ADMIN LOGIN
    if (data.email === ADMIN_EMAIL) {
        try {
            await signInWithEmailAndPassword(auth, data.email, data.password);
            router.push('/admin');
        } catch (error: any) {
            // Just-in-time creation for the default admin
            if (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') {
                try {
                    await createUserWithEmailAndPassword(auth, data.email, data.password);
                    router.push('/admin');
                } catch (creationError: any) {
                     toast({ 
                         variant: 'destructive', 
                         title: 'Admin Setup Error', 
                         description: 'Could not create initial admin.' 
                     });
                }
            } else {
                toast({ 
                    variant: 'destructive', 
                    title: 'Admin Login Failed', 
                    description: 'Invalid credentials.' 
                });
            }
        } finally {
            setIsSubmitting(false);
        }
        return;
    }

    // DRIVER LOGIN
    try {
        const userCredential = await signInWithEmailAndPassword(auth, data.email, data.password);
        await handleUserLogin(userCredential.user.uid);
    } catch (error: any) {
        toast({
            variant: 'destructive',
            title: 'Login Failed',
            description: 'Check your staff credentials and try again.',
        });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="w-full max-w-sm mx-auto shadow-lg border-2">
      <CardHeader className="text-center space-y-2">
        <div className="mx-auto w-fit mb-2">
          <Logo className="h-16 w-16 text-primary" />
        </div>
        <CardTitle className="text-3xl font-headline text-primary">Staff Login</CardTitle>
        <CardDescription>
          For Drivers and Administrators.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Staff Email</FormLabel>
                  <FormControl>
                    <Input placeholder="name@cruiser.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="••••••••" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full text-lg h-12" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="animate-spin" /> : 'Login'}
            </Button>
            <div className="text-center">
                <Button variant="link" asChild className="text-muted-foreground text-xs">
                    <a href="/student-login">Student? Use Roll Number Login</a>
                </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}


export default function LoginPage() {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  return (
    <div className="flex items-center justify-center min-h-screen bg-muted/30 p-4">
      {isClient ? <StaffLoginForm /> : <Card className="w-full max-w-sm mx-auto h-[450px] animate-pulse" />}
    </div>
  );
}
