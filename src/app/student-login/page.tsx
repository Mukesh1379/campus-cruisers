'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { useState, useEffect } from 'react';
import { getDoc, doc, setDoc, deleteDoc } from 'firebase/firestore';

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
import { Loader2, GraduationCap } from 'lucide-react';
import { Logo } from '@/components/icons';
import { useFirebase } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';

const DEFAULT_PASSWORD = 'spcet@1127';

const formSchema = z.object({
  rollNumber: z.string().min(1, {
    message: 'Roll number is required.',
  }),
  password: z.string().min(1, {
    message: 'Password is required.',
  }),
});

function StudentLoginForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { auth, firestore } = useFirebase();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      rollNumber: '',
      password: '',
    },
  });

  async function onSubmit(data: z.infer<typeof formSchema>) {
    if (isSubmitting) return;
    setIsSubmitting(true);

    if (!auth || !firestore) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Connection issue. Please refresh.',
      });
      setIsSubmitting(false);
      return;
    }

    const cleanRollNumber = data.rollNumber.trim().toUpperCase();
    const studentEmail = `${cleanRollNumber.toLowerCase()}@student.cruiser.com`;

    try {
      // 1. Always attempt normal Sign-in first (rate-limit friendly)
      try {
        await signInWithEmailAndPassword(auth, studentEmail, data.password);
        toast({ title: 'Welcome Back!', description: 'Redirecting to your dashboard.' });
        router.push('/student');
        return;
      } catch (signInError: any) {
        // Handle rate limiting specifically
        if (signInError.code === 'auth/too-many-requests') {
          throw signInError;
        }

        // Handle generic credential issues or unknown users
        const isPotentialNewUser = 
          signInError.code === 'auth/user-not-found' || 
          signInError.code === 'auth/invalid-credential';
          
        if (!isPotentialNewUser) {
           throw signInError;
        }
      }

      // 2. Activation Step: Check Firestore for an unactivated profile
      const unactivatedDocRef = doc(firestore, 'users', cleanRollNumber);
      const unactivatedDoc = await getDoc(unactivatedDocRef);

      if (unactivatedDoc.exists()) {
        if (data.password === DEFAULT_PASSWORD) {
          // Create the Auth account JIT
          const userCredential = await createUserWithEmailAndPassword(auth, studentEmail, data.password);
          const newUid = userCredential.user.uid;

          // Migrate profile from RollNumber-ID doc to UID-ID doc
          const newUserDocRef = doc(firestore, 'users', newUid);
          await setDoc(newUserDocRef, { 
            ...unactivatedDoc.data(), 
            id: newUid 
          }, { merge: true });
          
          // Cleanup the temporary roll-number document
          await deleteDoc(unactivatedDocRef).catch(() => {});

          toast({
            title: 'Account Activated',
            description: `Welcome, ${unactivatedDoc.data().name}! account activated.`,
          });
          router.push('/student');
        } else {
          toast({
            variant: 'destructive',
            title: 'Activation Required',
            description: `First time? Use default password: ${DEFAULT_PASSWORD}`,
          });
        }
      } else {
        toast({
          variant: 'destructive',
          title: 'Login Failed',
          description: 'Invalid roll number or password.',
        });
      }

    } catch (error: any) {
      let message = 'Invalid roll number or password.';
      
      if (error.code === 'auth/too-many-requests') {
        message = 'Too many attempts. Please wait a few minutes.';
      }

      toast({
        variant: 'destructive',
        title: 'Error',
        description: message,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-primary/5 p-4">
      <Card className="w-full max-w-sm mx-auto shadow-xl border-2">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto w-fit mb-2">
            <Logo className="h-16 w-16 text-primary" />
          </div>
          <CardTitle className="text-3xl font-headline text-primary flex items-center justify-center gap-2">
              <GraduationCap className="h-8 w-8" />
              Student Portal
          </CardTitle>
          <CardDescription>
            Enter roll number to track your bus.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="rollNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Roll Number</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. U2024001" {...field} className="uppercase font-medium" />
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
                {isSubmitting ? <Loader2 className="animate-spin" /> : 'Enter Tracking'}
              </Button>
              <div className="text-center border-t mt-4 pt-4">
                  <Button variant="link" asChild className="text-muted-foreground text-xs">
                      <a href="/login">Staff or Admin Login</a>
                  </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function StudentLoginPage() {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  return isClient ? <StudentLoginForm /> : <div className="min-h-screen bg-primary/5" />;
}
