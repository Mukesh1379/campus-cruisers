import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { User, Shield, BriefcaseBusiness } from "lucide-react";
import { Logo } from "@/components/icons";

export default function Home() {
  return (
    <div className="flex flex-col min-h-dvh">
      <header className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Logo className="h-8 w-8 text-primary" />
          <h1 className="text-2xl font-bold font-headline text-primary">Campus Cruiser</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/login">Staff Login</Link>
          </Button>
          <Button asChild>
            <Link href="/student-login">Student Login</Link>
          </Button>
        </div>
      </header>

      <main className="flex-grow">
        <section className="relative text-center py-20 md:py-28 lg:py-36 px-4 overflow-hidden bg-primary/5">
          <div className="absolute inset-0 bg-grid-slate-900/[0.04] bg-[10px_10px] [mask-image:linear-gradient(to_bottom,white_5%,transparent_90%)] dark:bg-grid-slate-400/[0.05]"></div>
          <div className="relative">
            <h2 className="text-4xl md:text-5xl font-bold font-headline tracking-tight">
              Smart &amp; Safe College Commutes
            </h2>
            <p className="mt-4 max-w-2xl mx-auto text-lg text-muted-foreground">
              Real-time bus tracking for students, seamless route management for admins, and a simple interface for drivers.
            </p>
             <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
                <Button asChild size="lg" className="h-14 px-8 text-lg">
                    <Link href="/student-login">Student Portal</Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="h-14 px-8 text-lg">
                    <Link href="/login">Driver & Admin Access</Link>
                </Button>
            </div>
          </div>
        </section>

        <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
           <h3 className="text-3xl font-bold font-headline text-center mb-12">Built for Everyone on Campus</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="text-center hover:shadow-lg transition-shadow duration-300">
              <CardHeader>
                <div className="mx-auto bg-primary/10 rounded-full p-3 w-fit">
                  <User className="h-8 w-8 text-primary" />
                </div>
                <CardTitle className="font-headline pt-4">For Students</CardTitle>
                <CardDescription>
                  Track your bus in real-time using your Roll Number.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="text-center hover:shadow-lg transition-shadow duration-300">
              <CardHeader>
                <div className="mx-auto bg-primary/10 rounded-full p-3 w-fit">
                  <BriefcaseBusiness className="h-8 w-8 text-primary" />
                </div>
                <CardTitle className="font-headline pt-4">For Drivers</CardTitle>
                <CardDescription>
                  Start your trip and share your location with a single tap.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="text-center hover:shadow-lg transition-shadow duration-300">
              <CardHeader>
                <div className="mx-auto bg-primary/10 rounded-full p-3 w-fit">
                  <Shield className="h-8 w-8 text-primary" />
                </div>
                <CardTitle className="font-headline pt-4">For Admins</CardTitle>
                <CardDescription>
                  Manage routes, drivers, and students, all in one place.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </section>
      </main>

      <footer className="text-center py-6 px-4 border-t">
        <p className="text-sm text-muted-foreground">&copy; {new Date().getFullYear()} Campus Cruiser. All Rights Reserved.</p>
      </footer>
    </div>
  );
}
