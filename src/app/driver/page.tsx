
'use client';

import { useState, useMemo, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Bus, Route, Wifi, WifiOff } from 'lucide-react';
import {
  useUser,
  useFirestore,
  useDoc,
  useMemoFirebase,
  setDocumentNonBlocking,
} from '@/firebase';
import { doc, serverTimestamp } from 'firebase/firestore';
import type { Route as RouteType, Driver } from '@/lib/data';

export default function DriverPage() {
  const [isLive, setIsLive] = useState(false);
  const { user } = useUser();
  const firestore = useFirestore();

  const userDocRef = useMemoFirebase(
    () => (user ? doc(firestore, 'users', user.uid) : null),
    [firestore, user?.uid]
  );
  const { data: driverData } = useDoc<Driver>(userDocRef);

  const routeRef = useMemoFirebase(
    () =>
      driverData?.routeId
        ? doc(firestore, 'bus_routes', driverData.routeId)
        : null,
    [firestore, driverData?.routeId]
  );
  const { data: routeData } = useDoc<RouteType>(routeRef);

  const locationDocRef = useMemoFirebase(() => {
    if (!user || !driverData?.routeId) return null;
    return doc(firestore, 'bus_locations', user.uid);
  }, [firestore, user?.uid, driverData?.routeId]);

  useEffect(() => {
    let watchId: number;

    if (isLive && locationDocRef) {
      const updateLocation = (position: GeolocationPosition) => {
        const { latitude, longitude } = position.coords;
        const locationData = {
          latitude,
          longitude,
          busRouteId: driverData?.routeId,
          driverId: user?.uid,
          timestamp: serverTimestamp(),
        };
        setDocumentNonBlocking(locationDocRef, locationData, { merge: true });
      };

      const handleError = (error: GeolocationPositionError) => {
        console.error('Geolocation error:', error);
      };

      navigator.geolocation.getCurrentPosition(updateLocation, handleError);
      watchId = navigator.geolocation.watchPosition(updateLocation, handleError, {
        enableHighAccuracy: true,
      });
    }

    return () => {
      if (watchId) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [isLive, locationDocRef, driverData?.routeId, user?.uid]);

  const driver = useMemo(() => driverData, [driverData]);
  const route = useMemo(() => routeData, [routeData]);

  if (!driver || !route) {
    return <div className="container mx-auto p-8">Loading driver data...</div>;
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold font-headline mb-2">
          Driver Dashboard
        </h1>
        <p className="text-muted-foreground mb-8">
          Welcome, {driver.name}. Here is your trip information.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Assigned Bus</CardTitle>
              <Bus className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{driver.busNumber}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Current Route</CardTitle>
              <Route className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{route?.name}</div>
            </CardContent>
          </Card>
        </div>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle className="font-headline">Location Sharing</CardTitle>
            <CardDescription>
              Toggle the switch to start or stop sharing your bus location with
              students.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-center py-12">
            <div className="flex flex-col items-center gap-4">
              <div className="flex items-center space-x-3">
                <Switch
                  id="location-switch"
                  checked={isLive}
                  onCheckedChange={setIsLive}
                  className="data-[state=checked]:bg-primary"
                  aria-label="Toggle location sharing"
                />
                <Label
                  htmlFor="location-switch"
                  className="text-lg font-medium"
                >
                  {isLive ? 'Sharing is Active' : 'Sharing is Inactive'}
                </Label>
              </div>
              {isLive ? (
                <div className="flex items-center text-primary">
                  <Wifi className="h-12 w-12" />
                  <p className="font-semibold text-lg ml-2">Live</p>
                </div>
              ) : (
                <div className="flex items-center text-muted-foreground">
                  <WifiOff className="h-12 w-12" />
                  <p className="font-semibold text-lg ml-2">Offline</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
