
'use client';

import { useAdminStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
import { PlusCircle, Edit, Trash, Phone } from 'lucide-react';
import { DriverForm } from './_components/driver-form';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

export default function DriversPage() {
  const { drivers, routes, deleteDriver } = useAdminStore();
  const { toast } = useToast();

  const getRouteName = (routeId: string) => {
    const route = routes.find((r) => r.id === routeId);
    return route ? route.name : <Badge variant="secondary">Unassigned</Badge>;
  };
  
  const handleDelete = (driverId: string) => {
    deleteDriver(driverId);
    toast({ title: "Driver Deleted", description: "The driver has been removed."});
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold font-headline">Manage Drivers</h1>
        <DriverForm>
            <Button>
            <PlusCircle className="mr-2 h-4 w-4" />
            Add Driver
            </Button>
        </DriverForm>
      </div>

      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email/Phone</TableHead>
              <TableHead>Bus Number</TableHead>
              <TableHead>Assigned Route</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {drivers.length > 0 ? drivers.map((driver) => (
              <TableRow key={driver.id}>
                <TableCell className="font-medium">{driver.name}</TableCell>
                <TableCell>
                  <div className="flex flex-col">
                    <span className="text-sm">{driver.email}</span>
                    {driver.phoneNumber && (
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {driver.phoneNumber}
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell>{driver.busNumber}</TableCell>
                <TableCell>{getRouteName(driver.routeId)}</TableCell>
                <TableCell className="text-right">
                    <div className="flex gap-2 justify-end">
                        <DriverForm driver={driver}>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                                <Edit className="h-4 w-4" />
                            </Button>
                        </DriverForm>
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive">
                                    <Trash className="h-4 w-4" />
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This action cannot be undone. This will permanently delete the driver.
                                </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDelete(driver.id)}>Delete</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                </TableCell>
              </TableRow>
            )) : (
              <TableRow>
                <TableCell colSpan={5} className="text-center h-24">No drivers found.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
