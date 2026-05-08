'use client';

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import {
  type Route,
  type Stop,
  type Driver,
  type Student,
  type Feedback,
} from './data';
import {
  doc,
  setDoc,
  deleteDoc,
  collection,
  writeBatch,
} from 'firebase/firestore';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { firebaseConfig } from '@/firebase/config';
import { initializeFirebase } from '@/firebase';

type AdminState = {
  routes: Route[];
  drivers: Driver[];
  students: Student[];
  feedbacks: Feedback[];
  setState: (newState: Partial<AdminState>) => void;
  addRoute: (route: Omit<Route, 'id'>) => Promise<void>;
  updateRoute: (route: Route) => Promise<void>;
  deleteRoute: (routeId: string) => Promise<void>;
  addDriver: (driver: Omit<Driver, 'id'> & {password: string}) => Promise<void>;
  updateDriver: (driver: Driver) => Promise<void>;
  deleteDriver: (driverId: string) => Promise<void>;
  addStudent: (student: Omit<Student, 'id' | 'routeId'> & {password: string}) => Promise<void>;
  bulkAddStudents: (students: (Omit<Student, 'id' | 'routeId'> & {password: string})[], onProgress: (p: number) => void) => Promise<{ success: number; errors: string[] }>;
  bulkDeleteStudents: (studentIds: string[]) => Promise<void>;
  updateStudent: (student: Omit<Student, 'routeId'>) => Promise<void>;
  deleteStudent: (studentId: string) => Promise<void>;
  updateFeedback: (feedback: Feedback) => Promise<void>;
};

const DEFAULT_STUDENT_PASSWORD = 'spcet@1127';

const getDb = () => {
    if (typeof window === 'undefined') return null;
    const { firestore } = initializeFirebase();
    return firestore;
};

export const useAdminStore = create<AdminState>()(
  immer((set, get) => ({
    routes: [],
    drivers: [],
    students: [],
    feedbacks: [],

    setState: (newState) => {
        set(state => {
            Object.assign(state, newState);
        });
    },

    addRoute: async (routeData) => {
        const firestore = getDb();
        if (!firestore) return;
        const routeRef = doc(collection(firestore, 'bus_routes'));
        
        const newStops = routeData.stops.map((stop, index) => ({
            id: `stop-${routeRef.id}-${index}`,
            name: stop.name,
            stopTime: stop.stopTime || '',
            order: index + 1,
            latitude: stop.latitude,
            longitude: stop.longitude,
        }));

        const newRoute: Route = { 
            id: routeRef.id,
            name: routeData.name, 
            stops: newStops
        };

        await setDoc(routeRef, newRoute);

        set(state => {
            state.routes.push(newRoute);
        });
    },

    updateRoute: async (route) => {
        const firestore = getDb();
        if (!firestore) return;
        const routeRef = doc(firestore, 'bus_routes', route.id);
        await setDoc(routeRef, route, { merge: true });
        set(state => {
            const index = state.routes.findIndex(r => r.id === route.id);
            if(index !== -1) {
                state.routes[index] = route;
            }
        });
    },

    deleteRoute: async (routeId) => {
        const firestore = getDb();
        if (!firestore) return;
        await deleteDoc(doc(firestore, 'bus_routes', routeId));
        set(state => {
            state.routes = state.routes.filter(r => r.id !== routeId);
        });
    },

    addDriver: async (driverData) => {
        const firestore = getDb();
        if (!firestore) throw new Error('Firestore not initialized');
        
        const tempApp = initializeApp(firebaseConfig, `temp-app-driver-${Date.now()}`);
        const tempAuth = getAuth(tempApp);

        try {
            const userCredential = await createUserWithEmailAndPassword(tempAuth, driverData.email, driverData.password);
            const newUserId = userCredential.user.uid;
            
            const { password, ...driverProfile } = driverData;
            const newDriverForDb = { ...driverProfile, userType: 'driver' };

            await setDoc(doc(firestore, 'users', newUserId), newDriverForDb);

            const newDriverForState: Driver = { id: newUserId, ...driverProfile };
            set(state => {
                state.drivers.push(newDriverForState);
            });
        } catch (error) {
            console.error("Error creating driver:", error);
            throw error;
        } finally {
            await deleteApp(tempApp);
        }
    },
    
    updateDriver: async (driver) => {
        const firestore = getDb();
        if (!firestore) return;
        const driverRef = doc(firestore, 'users', driver.id);
        await setDoc(driverRef, {...driver, userType: 'driver'}, { merge: true });
        set(state => {
            const index = state.drivers.findIndex(d => d.id === driver.id);
            if (index !== -1) {
                state.drivers[index] = driver;
            }
        });
    },

    deleteDriver: async (driverId) => {
        const firestore = getDb();
        if (!firestore) return;
        await deleteDoc(doc(firestore, 'users', driverId));
        set(state => {
            state.drivers = state.drivers.filter(d => d.id !== driverId);
        });
    },

    addStudent: async (studentData) => {
        const results = await get().bulkAddStudents([studentData], () => {});
        if (results.errors.length > 0) throw new Error(results.errors[0]);
    },

    bulkAddStudents: async (studentsData, onProgress) => {
        const firestore = getDb();
        if (!firestore) throw new Error('Firestore not initialized');
        const routes = get().routes;
        
        const results = { success: 0, errors: [] as string[] };
        
        // Deduplicate input data by studentId (Roll Number)
        const uniqueInputs = new Map();
        studentsData.forEach(s => {
            const id = s.studentId.trim().toUpperCase();
            uniqueInputs.set(id, s);
        });
        
        const uniqueStudentsToProcess = Array.from(uniqueInputs.values());
        const newStudentsForState: Student[] = [];

        const batchSize = 100;
        for (let i = 0; i < uniqueStudentsToProcess.length; i += batchSize) {
            const batch = writeBatch(firestore);
            const chunk = uniqueStudentsToProcess.slice(i, i + batchSize);

            chunk.forEach((studentData, index) => {
                const cleanRollNumber = studentData.studentId.trim().toUpperCase();
                const { password, ...studentProfile } = studentData;

                let routeId = '';
                if (studentProfile.stopId) {
                    for (const route of routes) {
                        if (route.stops.some((stop: Stop) => stop.id === studentProfile.stopId)) {
                            routeId = route.id;
                            break;
                        }
                    }
                }
                
                const studentWithRoute = { ...studentProfile, studentId: cleanRollNumber, routeId };
                const newStudentForDb = { ...studentWithRoute, userType: 'student' };

                const studentDocRef = doc(firestore, 'users', cleanRollNumber);
                batch.set(studentDocRef, newStudentForDb);
                
                newStudentsForState.push({ id: cleanRollNumber, ...studentWithRoute });
                results.success++;
                
                const currentProgress = Math.round(((i + index + 1) / uniqueStudentsToProcess.length) * 100);
                onProgress(currentProgress);
            });

            await batch.commit();
        }

        if (newStudentsForState.length > 0) {
            set(state => {
                const newIds = new Set(newStudentsForState.map(s => s.id));
                // Remove existing students from state that are being re-added
                state.students = state.students.filter(s => !newIds.has(s.id));
                state.students.push(...newStudentsForState);
            });
        }

        return results;
    },

    bulkDeleteStudents: async (studentIds) => {
        const firestore = getDb();
        if (!firestore) return;

        const batchSize = 100;
        for (let i = 0; i < studentIds.length; i += batchSize) {
            const batch = writeBatch(firestore);
            const chunk = studentIds.slice(i, i + batchSize);
            chunk.forEach(id => {
                batch.delete(doc(firestore, 'users', id));
            });
            await batch.commit();
        }

        set(state => {
            state.students = state.students.filter(s => !studentIds.includes(s.id));
        });
    },

    updateStudent: async (student) => {
        const firestore = getDb();
        const routes = get().routes;
        if (!firestore) return;

        let routeId = '';
        if (student.stopId) {
            for (const route of routes) {
                if (route.stops.some((stop: Stop) => stop.id === student.stopId)) {
                    routeId = route.id;
                    break;
                }
            }
        }
        
        const studentWithRoute = { ...student, routeId };
        const studentRef = doc(firestore, 'users', student.id);
        await setDoc(studentRef, {...studentWithRoute, userType: 'student'}, { merge: true });

        set(state => {
            const index = state.students.findIndex(s => s.id === student.id);
            if (index !== -1) {
                state.students[index] = studentWithRoute;
            }
        });
    },

    deleteStudent: async (studentId) => {
        const firestore = getDb();
        if (!firestore) return;
        await deleteDoc(doc(firestore, 'users', studentId));
        set(state => {
            state.students = state.students.filter(s => s.id !== studentId);
        });
    },

    updateFeedback: async (feedback) => {
        const firestore = getDb();
        if (!firestore) return;
        const feedbackRef = doc(firestore, 'feedback', feedback.id);
        await setDoc(feedbackRef, feedback, { merge: true });
        set(state => {
            const index = state.feedbacks.findIndex(f => f.id === feedback.id);
            if (index !== -1) {
                state.feedbacks[index] = feedback;
            }
        });
    },
  }))
);
