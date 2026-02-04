
import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { UserRole, Trip, Student } from './types';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import NewTrip from './components/NewTrip';
import ManageStudents from './components/ManageStudents';
import ContractPublic from './components/ContractPublic';
import { db } from './firebase';
import { 
  collection, 
  onSnapshot, 
  doc, 
  setDoc, 
  deleteDoc, 
  query, 
  orderBy 
} from 'firebase/firestore';

const App: React.FC = () => {
  const [userRole, setUserRole] = useState<UserRole | null>(() => {
    const saved = localStorage.getItem('patitour_role');
    return saved ? (saved as UserRole) : null;
  });

  const [trips, setTrips] = useState<Trip[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);

  // Sincronização em tempo real das Viagens
  useEffect(() => {
    const q = query(collection(db, 'trips'), orderBy('date', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const tripsData = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Trip));
      setTrips(tripsData);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Sincronização em tempo real dos Alunos
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'students'), (snapshot) => {
      const studentsData = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Student));
      setStudents(studentsData);
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = (role: UserRole) => {
    setUserRole(role);
    localStorage.setItem('patitour_role', role);
  };

  const handleLogout = () => {
    setUserRole(null);
    localStorage.removeItem('patitour_role');
  };

  const addTrip = async (trip: Trip) => {
    await setDoc(doc(db, 'trips', trip.id), trip);
  };

  const deleteTrip = async (id: string) => {
    // Deleta a viagem
    await deleteDoc(doc(db, 'trips', id));
    // Deleta os alunos vinculados a essa viagem (opcional, mas recomendado)
    const studentsToDelete = students.filter(s => s.tripId === id);
    for (const student of studentsToDelete) {
      await deleteDoc(doc(db, 'students', student.id));
    }
  };

  const updateTrip = async (updatedTrip: Trip) => {
    await setDoc(doc(db, 'trips', updatedTrip.id), updatedTrip);
  };

  const addStudent = async (student: Student) => {
    await setDoc(doc(db, 'students', student.id), student);
  };

  const updateStudent = async (updatedStudent: Student) => {
    await setDoc(doc(db, 'students', updatedStudent.id), updatedStudent);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#134a22] flex flex-col items-center justify-center p-10">
        <img 
          src="https://i.ibb.co/KcvPwB4h/patitour-2026-01-26-T090205-198.png" 
          alt="Patitour" 
          className="h-32 mb-8 invert brightness-0 animate-pulse"
        />
        <div className="w-64 h-1 bg-white/20 rounded-full overflow-hidden">
          <div className="w-1/2 h-full bg-white animate-[loading_1.5s_infinite_ease-in-out]"></div>
        </div>
        <p className="mt-6 text-white/60 font-black text-xs uppercase tracking-[0.4em]">Sincronizando Nuvem...</p>
        <style>{`
          @keyframes loading {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(200%); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <HashRouter>
      <Routes>
        <Route 
          path="/" 
          element={userRole ? <Navigate to="/dashboard" /> : <Login onLogin={handleLogin} />} 
        />
        
        <Route 
          path="/dashboard" 
          element={
            userRole ? (
              <Dashboard 
                role={userRole} 
                onLogout={handleLogout} 
                trips={trips} 
                students={students} 
                onDeleteTrip={deleteTrip}
                onAddStudent={addStudent}
              />
            ) : (
              <Navigate to="/" />
            )
          } 
        />

        <Route 
          path="/nova-viagem" 
          element={
            userRole === UserRole.ADMIN ? (
              <NewTrip onSave={addTrip} />
            ) : (
              <Navigate to="/dashboard" />
            )
          } 
        />

        <Route 
          path="/editar-viagem/:id" 
          element={
            userRole === UserRole.ADMIN ? (
              <NewTrip onSave={updateTrip} trips={trips} />
            ) : (
              <Navigate to="/dashboard" />
            )
          } 
        />

        <Route 
          path="/gerenciar-alunos/:tripId" 
          element={
            userRole ? (
              <ManageStudents 
                role={userRole} 
                trips={trips} 
                students={students} 
                onUpdateStudent={updateStudent}
              />
            ) : (
              <Navigate to="/" />
            )
          } 
        />

        <Route 
          path="/contrato/:tripId" 
          element={<ContractPublic trips={trips} onAddStudent={addStudent} />} 
        />
      </Routes>
    </HashRouter>
  );
};

export default App;
