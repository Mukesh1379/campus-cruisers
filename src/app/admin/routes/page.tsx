'use client';

import { useAdminStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { PlusCircle, Edit, Trash, Clock } from 'lucide-react';
import { RouteForm } from './_components/route-form';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

export default function RoutesPage() {
  const { routes, deleteRoute } = useAdminStore();
  const { toast } = useToast();

  const handleDelete = (routeId: string) => {
    deleteRoute(routeId);
    toast({ title: "Route Deleted", description: "The route has been removed."});
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold font-headline">Manage Routes</h1>
        <RouteForm>
          <Button>
            <PlusCircle className="mr-2 h-4 w-4" />
            Add Route
          </Button>
        </RouteForm>
      </div>

      {routes.length > 0 ? (
        <Accordion type="single" collapsible className="w-full space-y-2">
          {routes.map((route) => (
            <AccordionItem value={route.id} key={route.id} className="border rounded-lg bg-card">
              <AccordionTrigger className="px-4 hover:no-underline">
                <div className="flex justify-between items-center w-full">
                  <span className="font-semibold text-lg">{route.name}</span>
                  <div className="flex items-center gap-4">
                     <Badge>{route.stops.length} stops</Badge>
                     <div className="flex items-center gap-2">
                        <RouteForm route={route}>
                           <div role="button" onClick={(e) => e.stopPropagation()} className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-8 w-8">
                              <Edit className="h-4 w-4" />
                           </div>
                        </RouteForm>
                        <AlertDialog>
                           <AlertDialogTrigger asChild>
                              <div role="button" onClick={(e) => e.stopPropagation()} className="text-destructive hover:text-destructive inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent h-8 w-8">
                                 <Trash className="h-4 w-4"/>
                              </div>
                           </AlertDialogTrigger>
                           <AlertDialogContent>
                              <AlertDialogHeader>
                                 <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                 <AlertDialogDescription>
                                    This action cannot be undone. This will permanently delete the route and unassign any drivers or students.
                                 </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                 <AlertDialogCancel onClick={(e) => e.stopPropagation()}>Cancel</AlertDialogCancel>
                                 <AlertDialogAction onClick={(e) => { e.stopPropagation(); handleDelete(route.id); }}>Delete</AlertDialogAction>
                              </AlertDialogFooter>
                           </AlertDialogContent>
                        </AlertDialog>
                    </div>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 pt-0">
                <ul className="space-y-3 pt-2 border-t mt-2">
                  {route.stops.map((stop) => (
                    <li key={stop.id} className="flex items-center justify-between gap-3 p-2 rounded hover:bg-muted/50">
                      <div className="flex items-center gap-3">
                        <div className="bg-primary text-primary-foreground rounded-full h-6 w-6 flex items-center justify-center text-xs font-bold">
                            {stop.order}
                        </div>
                        <p className="font-medium">{stop.name}</p>
                      </div>
                      {stop.stopTime && (
                        <div className="flex items-center text-xs text-muted-foreground bg-muted px-2 py-1 rounded gap-1">
                          <Clock className="h-3 w-3" />
                          {stop.stopTime}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      ) : (
        <div className="text-center py-20 text-muted-foreground border rounded-lg">
            <p className="text-lg">No routes found.</p>
            <p className="text-sm">Click "Add Route" to get started.</p>
        </div>
      )}
    </div>
  );
}