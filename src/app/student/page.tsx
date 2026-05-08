'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Send, Clock, MapPin, Bus } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRef, useMemo } from 'react';
import {
  useUser,
  useFirestore,
  useDoc,
  useMemoFirebase,
  addDocumentNonBlocking,
  useCollection,
} from '@/firebase';
import { doc, collection, query, where } from 'firebase/firestore';
import type { Route, Stop, BusLocation } from '@/lib/data';
import dynamic from 'next/dynamic';

const LeafletMap = dynamic(() => import('@/components/leaflet-map'), {
  ssr: false,
  loading: () => (
    <div className="w-full aspect-video rounded-lg bg-muted animate-pulse" />
  ),
});

export default function StudentPage() {
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const { user } = useUser();
  const firestore = useFirestore();

  const userDocRef = useMemoFirebase(
    () => (user ? doc(firestore, 'users', user.uid) : null),
    [firestore, user?.uid]
  );
  const { data: studentData } = useDoc(userDocRef);

  const routeRef = useMemoFirebase(
    () =>
      studentData?.routeId
        ? doc(firestore, 'bus_routes', studentData.routeId)
        : null,
    [firestore, studentData?.routeId]
  );
  const { data: routeData } = useDoc<Route>(routeRef);

  const busLocationsQuery = useMemoFirebase(
    () =>
      routeData
        ? query(
            collection(firestore, 'bus_locations'),
            where('busRouteId', '==', routeData.id)
          )
        : null,
    [firestore, routeData?.id]
  );
  const { data: busLocations } = useCollection<BusLocation>(busLocationsQuery);

  const myRoute = useMemo(() => {
    if (!routeData) return null;
    return routeData;
  }, [routeData]);

  const myStop = useMemo(() => {
    if (!myRoute || !studentData?.stopId) return null;
    return myRoute.stops.find((s: Stop) => s.id === studentData.stopId) || null;
  }, [myRoute, studentData?.stopId]);

  async function submitFeedback(formData: FormData) {
    const message = formData.get('feedback') as string;
    if (message && message.trim().length > 0 && user && studentData) {
      const feedbackData = {
        studentId: user.uid,
        studentName: studentData.name,
        studentEmail: studentData.email,
        message,
        timestamp: new Date().toISOString(),
        isRead: false,
      };

      const feedbackColRef = collection(firestore, 'feedback');
      addDocumentNonBlocking(feedbackColRef, feedbackData);

      toast({
        title: 'Feedback Sent!',
        description: "Thank you for your feedback. We'll look into it shortly.",
      });

      formRef.current?.reset();
    }
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-8">
        <div className="lg:w-2/3">
          <div className="mb-6">
            <h1 className="text-3xl font-bold font-headline mb-1">
              Welcome, {studentData?.name || 'Student'}
            </h1>
            <p className="text-muted-foreground">
              Tracking your campus commute in real-time.
            </p>
          </div>

          <Card className="mb-8 border-2">
            <CardHeader className="pb-2">
                <CardTitle className="text-xl font-headline flex items-center gap-2">
                    <Bus className="h-5 w-5 text-primary" />
                    Live Bus Tracking
                </CardTitle>
            </CardHeader>
            <CardContent>
                {myRoute ? (
                    <div className="bg-primary/5 p-4 rounded-lg border border-primary/20 mb-4 flex items-start gap-4">
                        <MapPin className="h-6 w-6 text-primary mt-1 shrink-0" />
                        <div>
                            <p className="font-semibold text-lg">{myRoute.name}</p>
                            <p className="text-sm text-muted-foreground">
                                Your assigned stop: <span className="font-bold text-foreground">{myStop?.name || 'Unassigned'}</span>
                                {myStop?.stopTime && <span className="ml-2 font-medium text-primary">(@ {myStop.stopTime})</span>}
                            </p>
                        </div>
                    </div>
                ) : (
                    <p className="text-muted-foreground mb-4 italic">
                        No route assigned. Showing campus default map.
                    </p>
                )}
                <LeafletMap />
            </CardContent>
          </Card>
        </div>

        <div className="lg:w-1/3 flex flex-col gap-8">
            {myRoute ? (
              <Card className="flex-1 shadow-md">
                <CardHeader>
                  <CardTitle className="font-headline">Route Stops</CardTitle>
                  <CardDescription>Sequence of stops for {myRoute.name}.</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-4">
                    {myRoute.stops.sort((a,b) => a.order - b.order).map((stop: Stop) => {
                      const isMyStop = stop.id === studentData?.stopId;
                      return (
                        <li key={stop.id} className="flex items-start gap-4">
                          <div className="flex flex-col items-center">
                            <div className={`rounded-full h-8 w-8 flex items-center justify-center font-bold text-sm ${isMyStop ? 'bg-accent text-accent-foreground ring-2 ring-primary' : 'bg-primary text-primary-foreground'}`}>
                              {stop.order}
                            </div>
                            {stop.order < myRoute.stops.length && (
                              <div className="w-px h-6 bg-border"></div>
                            )}
                          </div>
                          <div className="flex-1">
                            <p className={`font-semibold ${isMyStop ? 'text-primary' : ''}`}>
                                {stop.name}
                                {isMyStop && <span className="ml-2 text-xs bg-primary/10 px-2 py-0.5 rounded text-primary uppercase">Your Stop</span>}
                            </p>
                            <div className="flex items-center text-sm text-muted-foreground">
                              <Clock className="w-3 h-3 mr-1.5" />
                              <span>{stop.stopTime || 'No scheduled time'}</span>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </CardContent>
              </Card>
            ) : (
                <Card className="border-dashed border-2">
                    <CardHeader>
                        <CardTitle className="font-headline text-muted-foreground">No Route Assigned</CardTitle>
                        <CardDescription>
                            Please contact an administrator to be assigned to a bus route.
                        </CardDescription>
                    </CardHeader>
                </Card>
            )}
          <Card className="shadow-md">
            <CardHeader>
              <CardTitle className="font-headline">Have Feedback?</CardTitle>
              <CardDescription>
                Report delays or suggest improvements.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                ref={formRef}
                action={submitFeedback}
                className="space-y-4"
              >
                <div>
                  <Label htmlFor="feedback" className="sr-only">
                    Feedback Message
                  </Label>
                  <Textarea
                    id="feedback"
                    name="feedback"
                    placeholder="Type your message here..."
                    required
                    rows={4}
                    className="resize-none"
                  />
                </div>
                <Button type="submit" className="w-full">
                  <Send className="mr-2 h-4 w-4" />
                  Submit Feedback
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}