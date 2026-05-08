
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useFirestore, useDoc, useMemoFirebase, setDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import { MapPin, Save, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import dynamic from 'next/dynamic';

const MapPicker = dynamic(() => import('./_components/map-picker'), {
  ssr: false,
  loading: () => <div className="w-full aspect-video rounded-lg bg-muted animate-pulse" />,
});

export default function SettingsPage() {
  const { toast } = useToast();
  const firestore = useFirestore();
  const [isSaving, setIsSaving] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number } | null>(null);

  const settingsRef = useMemoFirebase(() => doc(firestore, 'settings', 'campus'), [firestore]);
  const { data: currentSettings, isLoading } = useDoc(settingsRef);

  useEffect(() => {
    if (currentSettings?.latitude && currentSettings?.longitude && !selectedLocation) {
      setSelectedLocation({ lat: currentSettings.latitude, lng: currentSettings.longitude });
    }
  }, [currentSettings, selectedLocation]);

  const handleSave = () => {
    if (!selectedLocation || !settingsRef) return;
    
    setIsSaving(true);
    setDocumentNonBlocking(settingsRef, {
      latitude: selectedLocation.lat,
      longitude: selectedLocation.lng,
    }, { merge: true });

    // Since it's non-blocking, we show success immediately
    toast({
      title: "Campus Location Updated",
      description: `Default location set to: ${selectedLocation.lat.toFixed(4)}, ${selectedLocation.lng.toFixed(4)}`,
    });
    setIsSaving(false);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold font-headline mb-6">System Settings</h1>
      
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-primary" />
                Campus Default Location
              </CardTitle>
              <CardDescription>
                Click on the map below to pinpoint the exact location that will serve as the campus center for all students.
              </CardDescription>
            </div>
            <Button onClick={handleSave} disabled={isSaving || !selectedLocation}>
              {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Save Location
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="p-4 bg-muted rounded-lg flex items-center justify-between text-sm">
               <div>
                  <span className="font-semibold">Selected Coordinates:</span>{' '}
                  {selectedLocation ? `${selectedLocation.lat.toFixed(6)}, ${selectedLocation.lng.toFixed(6)}` : 'None selected'}
               </div>
               {selectedLocation && (
                  <Button variant="ghost" size="sm" onClick={() => setSelectedLocation(null)}>Reset</Button>
               )}
            </div>
            
            <MapPicker 
              initialLocation={currentSettings ? { lat: currentSettings.latitude, lng: currentSettings.longitude } : undefined}
              onLocationSelect={setSelectedLocation} 
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
