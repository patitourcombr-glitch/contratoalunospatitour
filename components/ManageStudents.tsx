
import React, { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Trip, Student, UserRole } from '../types';
import { downloadCSV } from '../utils';
import { 
  ArrowLeft, 
  Search, 
  Eye, 
  Edit, 
  FileText, 
  Download, 
  Phone, 
  Copy, 
  ExternalLink, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  Save, 
  UserCheck, 
  X,
  User,
  ShieldCheck,
  HeartPulse,
  MapPin,
  Calendar,
  AlertTriangle,
  ClipboardList,
  Utensils,
  Map as MapIcon
} from 'lucide-react';

interface ManageStudentsProps {
  role: UserRole;
  trips: Trip[];
  students: Student[];
  onUpdateStudent: (student: Student) => void;
}

const ManageStudents: React.FC<ManageStudentsProps> = ({ role, trips, students, onUpdateStudent }) => {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('TODOS');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [viewingContract, setViewingContract] = useState(false);
  const contractRef = useRef<HTMLDivElement>(null);

  const trip = trips.find(t => t.id === tripId);
  const tripStudents = students.filter(s => s.tripId === tripId);

  const isAdmin = role === UserRole.ADMIN;

  const filtered = tripStudents.filter(s => {
    const cleanSearch = searchTerm.replace(/\D/g, '');
    const nameMatch = s.name.toLowerCase().includes(searchTerm.toLowerCase());
    const guardianMatch = s.legalGuardian.name.toLowerCase().includes(searchTerm.toLowerCase());
    const cpfMatch = cleanSearch && s.cpf.replace(/\D/g, '').includes(cleanSearch);
    
    const matchesSearch = nameMatch || guardianMatch || cpfMatch;
    const matchesStatus = statusFilter === 'TODOS' || 
                         (statusFilter === 'PAGOS' && s.status === 'PAGO') ||
                         (statusFilter === 'PENDENTES' && s.status === 'PENDENTE') ||
                         (statusFilter === 'ATRASADOS' && s.status === 'ATRASADO');
    return matchesSearch && matchesStatus;
  });

  const handleDownloadPDF = () => {
    const element = contractRef.current;
    if (!element || !selectedStudent) return;
    
    // Configura o PDF para página única infinita baseada na altura do elemento
    const opt = {
      margin: 0,
      filename: `Contrato_Patitour_${selectedStudent.name.replace(/\s+/g, '_')}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, logging: false, letterRendering: true },
      jsPDF: { unit: 'px', format: [element.offsetWidth, element.offsetHeight], orientation: 'portrait' }
    };

    // @ts-ignore
    html2pdf().from(element).set(opt).save();
  };

  const handleCopyCPF = (cpf: string) => {
    navigator.clipboard.writeText(cpf.replace(/\D/g, ''));
    alert('CPF copiado para a área de transferência!');
  };

  const handleConsultCPF = () => {
    window.open(`https://servicos.receita.fazenda.gov.br/servicos/cpf/consultasituacao/consultapublica.asp`, '_blank');
  };

  const handleWhatsApp = (phone: string) => {
    const cleanPhone = phone.replace(/\D/g, '');
    window.open(`https://wa.me/55${cleanPhone}`, '_blank');
  };

  const exportMedicalList = () => {
    const medicalStudents = tripStudents
      .filter(s => s.medicalInfo.preExistingDisease || s.medicalInfo.allergy || s.medicalInfo.foodRestriction || s.medicalInfo.isPCD)
      .map(s => ({
        Aluno: s.name,
        CPF: s.cpf,
        Turma: s.selectedClass,
        Alergias: s.medicalInfo.allergy ? s.medicalInfo.allergyDetail : 'NÃO',
        'Doença Pre-existente': s.medicalInfo.preExistingDisease ? s.medicalInfo.preExistingDiseaseDetail : 'NÃO',
        'Restrição Alimentar': s.medicalInfo.foodRestriction ? s.medicalInfo.foodRestrictionDetail : 'NÃO',
        PCD: s.medicalInfo.isPCD ? s.medicalInfo.isPCDDetail : 'NÃO',
        Observações: s.medicalInfo.behavioralObservations,
        'Responsável Legal': s.legalGuardian.name,
        Telefone: s.legalGuardian.phone
      }));
    
    if (medicalStudents.length === 0) return alert('Nenhum aluno com observações médicas.');
    downloadCSV(medicalStudents, `Ficha_Medica_${trip?.title.replace(/\s/g, '_')}`);
  };

  const exportPaidList = () => {
    const paidStudents = tripStudents
      .filter(s => s.status === 'PAGO')
      .map(s => ({
        Aluno: s.name,
        CPF: s.cpf,
        RG: s.rg,
        'Data Nascimento': s.birthDate,
        Turma: s.selectedClass,
        'Responsável Legal': s.legalGuardian.name,
        CPF_Responsavel: s.legalGuardian.cpf,
        Telefone: s.legalGuardian.phone,
        Email: s.legalGuardian.email,
        'Responsável Financeiro': s.financialGuardian.name,
        CPF_Financeiro: s.financialGuardian.cpf,
        Status: s.status,
        'Assinado em': s.signedAt
      }));
    
    if (paidStudents.length === 0) return alert('Nenhum aluno com status PAGO.');
    downloadCSV(paidStudents, `Lista_Passageiros_${trip?.title.replace(/\s/g, '_')}`);
  };

  const handleSaveStudentEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedStudent) {
      onUpdateStudent(selectedStudent);
      setEditMode(false);
      alert('Cadastro atualizado com sucesso!');
    }
  };

  if (!trip) return <div className="p-12 text-center font-bold text-gray-400 uppercase tracking-widest">Viagem não encontrada.</div>;

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <header className="bg-[#134a22] text-white p-4 shadow-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-6">
            <button onClick={() => navigate('/dashboard')} className="hover:bg-white/10 p-2 rounded-lg transition-colors">
              <ArrowLeft size={24} />
            </button>
            <img 
              src="https://i.ibb.co/KcvPwB4h/patitour-2026-01-26-T090205-198.png" 
              alt="Patitour" 
              className="h-10 invert brightness-0 hidden sm:block"
            />
            <div className="w-px h-8 bg-white/10 hidden md:block" />
            <div>
              <h1 className="text-xl font-black uppercase tracking-tight">{trip.title}</h1>
              <p className="text-[10px] opacity-75 font-bold uppercase tracking-widest">{trip.school} • {trip.date}</p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-3">
            <button onClick={exportPaidList} className="bg-white/10 hover:bg-white/20 px-4 py-2 rounded-xl text-[10px] font-black uppercase flex items-center gap-2 transition-colors tracking-widest border border-white/20">
              <Download size={16} /> LISTA PASSAGEIROS
            </button>
            <button onClick={exportMedicalList} className="bg-white/10 hover:bg-white/20 px-4 py-2 rounded-xl text-[10px] font-black uppercase flex items-center gap-2 transition-colors tracking-widest border border-white/20">
              <FileText size={16} /> FICHA MÉDICA
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto mt-8 px-4">
        <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-gray-100">
          <div className="flex flex-col md:flex-row gap-4 mb-10">
            <div className="flex-1 relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400">
                <Search size={18} />
              </span>
              <input 
                type="text"
                placeholder="Filtrar passageiro por nome ou CPF..."
                className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-1 focus:ring-[#134a22] font-medium"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <select 
              className="bg-gray-50 border border-gray-200 px-6 py-4 rounded-2xl font-black text-[10px] uppercase text-gray-500 focus:outline-none tracking-widest"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="TODOS">TODOS OS ALUNOS</option>
              <option value="PAGOS">PAGOS</option>
              <option value="PENDENTES">PENDENTES</option>
              <option value="ATRASADOS">ATRASADOS</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] border-b border-gray-50">
                <tr>
                  <th className="pb-6 px-4">Status</th>
                  <th className="pb-6 px-4">Passageiro</th>
                  <th className="pb-6 px-4">Turma</th>
                  <th className="pb-6 px-4">Responsável</th>
                  <th className="pb-6 px-4 text-center">Gestão</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(student => (
                  <tr key={student.id} className="group hover:bg-gray-50/50 transition-colors">
                    <td className="py-6 px-4">
                      {student.status === 'PAGO' ? (
                        <span className="bg-green-100 text-green-700 text-[10px] font-black px-3 py-1.5 rounded-full flex items-center gap-2 w-fit uppercase tracking-wider"><CheckCircle2 size={12} /> Pago</span>
                      ) : student.status === 'ATRASADO' ? (
                        <span className="bg-red-100 text-red-700 text-[10px] font-black px-3 py-1.5 rounded-full flex items-center gap-2 w-fit uppercase tracking-wider"><AlertCircle size={12} /> Atrasado</span>
                      ) : (
                        <span className="bg-orange-100 text-orange-700 text-[10px] font-black px-3 py-1.5 rounded-full flex items-center gap-2 w-fit uppercase tracking-wider"><Clock size={12} /> Pendente</span>
                      )}
                    </td>
                    <td className="py-6 px-4">
                      <p className="font-black text-gray-800 uppercase text-sm flex items-center gap-2">
                        {student.name}
                        {(student.medicalInfo.preExistingDisease || student.medicalInfo.allergy || student.medicalInfo.isPCD) && (
                          <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" title="Alerta de Saúde"></span>
                        )}
                      </p>
                      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{student.cpf}</p>
                    </td>
                    <td className="py-6 px-4">
                      <span className="bg-gray-100 text-gray-500 text-[10px] font-black px-2 py-1 rounded uppercase border border-gray-200">{student.selectedClass}</span>
                    </td>
                    <td className="py-6 px-4">
                      <p className="font-bold text-gray-600 text-sm uppercase">{student.legalGuardian.name}</p>
                      <p className="text-[10px] text-gray-400 font-bold uppercase">{student.legalGuardian.phone}</p>
                    </td>
                    <td className="py-6 px-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button 
                          onClick={() => { setSelectedStudent(student); setEditMode(false); setViewingContract(false); }}
                          className="p-3 bg-white border border-gray-200 rounded-xl text-gray-400 hover:bg-[#134a22] hover:text-white transition-all shadow-sm group-hover:border-[#134a22]"
                          title="Ficha Detalhada"
                        >
                          <Eye size={18} />
                        </button>
                        <button 
                          onClick={() => { setSelectedStudent(student); setEditMode(true); setViewingContract(false); }}
                          className="p-3 bg-white border border-gray-200 rounded-xl text-gray-400 hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                          title="Editar Cadastro"
                        >
                          <Edit size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Modal Ficha de Gestão */}
      {selectedStudent && !viewingContract && (
        <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-4 backdrop-blur-md">
          <div className="bg-white w-full max-w-6xl rounded-[3.5rem] shadow-2xl overflow-hidden animate-in zoom-in duration-300 border border-white/20">
            <div className="bg-[#134a22] p-8 text-white flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="bg-white/10 p-3 rounded-2xl">
                  <UserCheck size={28} className="text-white" />
                </div>
                <h3 className="text-2xl font-black uppercase tracking-widest">
                  {editMode ? 'Editar Cadastro do Aluno' : 'Ficha de Gestão do Aluno'}
                </h3>
              </div>
              <button onClick={() => setSelectedStudent(null)} className="bg-white/10 hover:bg-white/30 w-12 h-12 rounded-full flex items-center justify-center transition-all font-bold text-2xl">
                <X size={24} />
              </button>
            </div>
            
            <form onSubmit={handleSaveStudentEdit} className="p-12 max-h-[85vh] overflow-y-auto">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
                
                {/* 01 Dados do Aluno */}
                <div className="space-y-8">
                  <h4 className="flex items-center gap-3 text-[#134a22] font-black text-[10px] uppercase tracking-[0.4em]">
                    <span className="bg-[#134a22] text-white w-7 h-7 rounded flex items-center justify-center">01</span> DADOS DO ALUNO
                  </h4>
                  <div className="bg-gray-50/50 p-8 rounded-[2.5rem] border border-gray-100 space-y-8 relative overflow-hidden">
                    <div>
                      <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">NOME COMPLETO</label>
                      {editMode ? (
                        <input className="w-full px-5 py-3 border border-gray-200 rounded-xl outline-none focus:ring-1 focus:ring-[#134a22] uppercase font-bold text-sm" value={selectedStudent.name} onChange={e => setSelectedStudent({...selectedStudent, name: e.target.value.toUpperCase()})} />
                      ) : (
                        <p className="font-black text-gray-800 uppercase text-base leading-tight">{selectedStudent.name}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">CPF ALUNO</label>
                      <div className="flex items-center gap-3">
                        {editMode ? (
                          <input className="w-full px-5 py-3 border border-gray-200 rounded-xl outline-none focus:ring-1 focus:ring-[#134a22] font-bold text-sm" value={selectedStudent.cpf} onChange={e => setSelectedStudent({...selectedStudent, cpf: e.target.value})} />
                        ) : (
                          <p className="font-black text-gray-700 text-base">{selectedStudent.cpf}</p>
                        )}
                        {!editMode && (
                          <div className="flex gap-1.5">
                            <button type="button" onClick={() => handleCopyCPF(selectedStudent.cpf)} className="p-2.5 bg-white border border-gray-200 rounded-xl text-gray-400 hover:text-[#134a22] hover:border-[#134a22] transition-all shadow-sm"><Copy size={16} /></button>
                            <button type="button" onClick={handleConsultCPF} className="p-2.5 bg-white border border-gray-200 rounded-xl text-gray-400 hover:text-[#134a22] hover:border-[#134a22] transition-all shadow-sm"><ExternalLink size={16} /></button>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">RG</label>
                        {editMode ? (
                          <input className="w-full px-4 py-2 border border-gray-200 rounded-xl outline-none font-bold uppercase text-xs" value={selectedStudent.rg} onChange={e => setSelectedStudent({...selectedStudent, rg: e.target.value.toUpperCase()})} />
                        ) : (
                          <p className="font-black text-gray-600 text-sm uppercase tracking-tighter">{selectedStudent.rg || 'N/A'}</p>
                        )}
                      </div>
                      <div>
                        <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">TURMA</label>
                        {editMode ? (
                          <select className="w-full px-4 py-2 border border-gray-200 rounded-xl outline-none font-bold text-xs uppercase" value={selectedStudent.selectedClass} onChange={e => setSelectedStudent({...selectedStudent, selectedClass: e.target.value})}>
                            {trip.authorizedClasses.map(c => <option key={c} value={c}>{c}</option>)}
                          </select>
                        ) : (
                          <span className="bg-[#134a22]/5 text-[#134a22] px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest border border-[#134a22]/10">{selectedStudent.selectedClass}</span>
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">NASCIMENTO</label>
                      {editMode ? (
                        <input className="w-full px-4 py-2 border border-gray-200 rounded-xl outline-none font-bold text-xs" value={selectedStudent.birthDate} onChange={e => setSelectedStudent({...selectedStudent, birthDate: e.target.value})} />
                      ) : (
                        <p className="font-bold text-gray-600 text-sm">{selectedStudent.birthDate}</p>
                      )}
                    </div>
                    <div className="pt-4 border-t border-gray-100">
                      <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-3">STATUS FINANCEIRO</label>
                      {editMode ? (
                        <select className="w-full px-5 py-3 border border-gray-200 rounded-xl font-black uppercase text-xs outline-none focus:ring-1 focus:ring-[#134a22]" value={selectedStudent.status} onChange={e => setSelectedStudent({...selectedStudent, status: e.target.value as any})}>
                          <option value="PENDENTE">PENDENTE</option>
                          <option value="PAGO">PAGO</option>
                          <option value="ATRASADO">ATRASADO</option>
                        </select>
                      ) : (
                        <span className={`text-[11px] font-black uppercase tracking-widest ${selectedStudent.status === 'PAGO' ? 'text-green-600' : selectedStudent.status === 'ATRASADO' ? 'text-red-600' : 'text-orange-500'}`}>
                          {selectedStudent.status}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* 02 Responsáveis */}
                <div className="space-y-8">
                  <h4 className="flex items-center gap-3 text-[#134a22] font-black text-[10px] uppercase tracking-[0.4em]">
                    <span className="bg-[#134a22] text-white w-7 h-7 rounded flex items-center justify-center">02</span> RESPONSÁVEIS
                  </h4>
                  <div className="bg-gray-50/50 p-8 rounded-[2.5rem] border border-gray-100 space-y-8 shadow-sm">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                         <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">RESPONSÁVEL LEGAL</label>
                         {!editMode && <User size={14} className="text-gray-300" />}
                      </div>
                      {editMode ? (
                        <div className="space-y-3">
                          <input className="w-full px-4 py-2 border border-gray-200 rounded-xl text-xs uppercase font-bold" placeholder="Nome" value={selectedStudent.legalGuardian.name} onChange={e => setSelectedStudent({...selectedStudent, legalGuardian: {...selectedStudent.legalGuardian, name: e.target.value.toUpperCase()}})} />
                          <div className="grid grid-cols-2 gap-2">
                             <input className="w-full px-4 py-2 border border-gray-200 rounded-xl text-xs" placeholder="CPF" value={selectedStudent.legalGuardian.cpf} onChange={e => setSelectedStudent({...selectedStudent, legalGuardian: {...selectedStudent.legalGuardian, cpf: e.target.value}})} />
                             <input className="w-full px-4 py-2 border border-gray-200 rounded-xl text-xs uppercase font-bold" placeholder="RG" value={selectedStudent.legalGuardian.rg} onChange={e => setSelectedStudent({...selectedStudent, legalGuardian: {...selectedStudent.legalGuardian, rg: e.target.value.toUpperCase()}})} />
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <p className="font-black text-gray-800 uppercase text-sm leading-tight">{selectedStudent.legalGuardian.name}</p>
                          <p className="text-[10px] text-gray-400 font-bold uppercase">{selectedStudent.legalGuardian.cpf} • {selectedStudent.legalGuardian.rg}</p>
                        </div>
                      )}
                    </div>

                    <div className="space-y-4">
                      <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest">CONTATOS</label>
                      {editMode ? (
                        <div className="space-y-3">
                           <input className="w-full px-4 py-2 border border-gray-200 rounded-xl text-xs" placeholder="WhatsApp" value={selectedStudent.legalGuardian.phone} onChange={e => setSelectedStudent({...selectedStudent, legalGuardian: {...selectedStudent.legalGuardian, phone: e.target.value}})} />
                           <input className="w-full px-4 py-2 border border-gray-200 rounded-xl text-xs lowercase" placeholder="Email" value={selectedStudent.legalGuardian.email} onChange={e => setSelectedStudent({...selectedStudent, legalGuardian: {...selectedStudent.legalGuardian, email: e.target.value.toLowerCase()}})} />
                           <input className="w-full px-4 py-2 border border-gray-200 rounded-xl text-[10px] uppercase font-bold" placeholder="Endereço" value={selectedStudent.legalGuardian.address} onChange={e => setSelectedStudent({...selectedStudent, legalGuardian: {...selectedStudent.legalGuardian, address: e.target.value.toUpperCase()}})} />
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between bg-white px-5 py-3 rounded-2xl border border-gray-100 shadow-sm">
                            <p className="font-black text-[#134a22] text-sm tracking-tight">{selectedStudent.legalGuardian.phone}</p>
                            <button type="button" onClick={() => handleWhatsApp(selectedStudent.legalGuardian.phone)} className="text-green-500 hover:scale-125 transition-all"><Phone size={20} fill="currentColor" /></button>
                          </div>
                          <p className="text-[10px] text-gray-400 font-bold lowercase italic truncate px-1">{selectedStudent.legalGuardian.email}</p>
                          <p className="text-[10px] text-gray-400 font-bold uppercase leading-relaxed border-t border-gray-50 pt-4 px-1">{selectedStudent.legalGuardian.address}</p>
                        </div>
                      )}
                    </div>

                    <div className="bg-[#fff9f0] p-6 rounded-[2rem] border border-[#f5e1c5] space-y-4">
                      <div className="flex items-center justify-between">
                         <label className="text-[9px] font-black text-orange-400 uppercase tracking-widest">PAGADOR (FINANCEIRO)</label>
                         {!editMode && <ShieldCheck size={14} className="text-orange-200" />}
                      </div>
                      {editMode ? (
                         <div className="space-y-3">
                           <input className="w-full px-4 py-2 border border-orange-100 rounded-xl text-xs uppercase font-bold outline-none focus:ring-1 focus:ring-orange-400" placeholder="Nome" value={selectedStudent.financialGuardian.name} onChange={e => setSelectedStudent({...selectedStudent, financialGuardian: {...selectedStudent.financialGuardian, name: e.target.value.toUpperCase()}})} />
                           <input className="w-full px-4 py-2 border border-orange-100 rounded-xl text-xs outline-none focus:ring-1 focus:ring-orange-400" placeholder="CPF" value={selectedStudent.financialGuardian.cpf} onChange={e => setSelectedStudent({...selectedStudent, financialGuardian: {...selectedStudent.financialGuardian, cpf: e.target.value}})} />
                         </div>
                      ) : (
                        <div className="space-y-1">
                          <p className="font-black text-gray-700 uppercase text-xs leading-tight tracking-tight">{selectedStudent.financialGuardian.name}</p>
                          <p className="text-[9px] font-black text-gray-400 tracking-[0.2em]">{selectedStudent.financialGuardian.cpf}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 03 Ficha Médica */}
                <div className="space-y-8">
                  <h4 className="flex items-center gap-3 text-[#134a22] font-black text-[10px] uppercase tracking-[0.4em]">
                    <span className="bg-[#134a22] text-white w-7 h-7 rounded flex items-center justify-center">03</span> FICHA MÉDICA
                  </h4>
                  <div className="space-y-4">
                    
                    {/* Alergias */}
                    <div className={`p-6 rounded-[2rem] border transition-all ${selectedStudent.medicalInfo.allergy ? 'bg-red-50 border-red-100 shadow-sm' : 'bg-gray-50/50 border-gray-100'}`}>
                      <div className="flex items-center justify-between mb-4">
                        <label className={`text-[9px] font-black uppercase tracking-widest ${selectedStudent.medicalInfo.allergy ? 'text-red-400' : 'text-gray-400'}`}>ALERGIAS</label>
                        {selectedStudent.medicalInfo.allergy && <AlertTriangle size={14} className="text-red-300" />}
                      </div>
                      {editMode ? (
                         <div className="space-y-3">
                           <div className="flex p-1 bg-white border border-gray-100 rounded-full">
                             <button type="button" onClick={() => setSelectedStudent({...selectedStudent, medicalInfo: {...selectedStudent.medicalInfo, allergy: true}})} className={`flex-1 py-1.5 rounded-full text-[9px] font-black uppercase transition-all ${selectedStudent.medicalInfo.allergy ? 'bg-red-500 text-white' : 'text-gray-300'}`}>SIM</button>
                             <button type="button" onClick={() => setSelectedStudent({...selectedStudent, medicalInfo: {...selectedStudent.medicalInfo, allergy: false}})} className={`flex-1 py-1.5 rounded-full text-[9px] font-black uppercase transition-all ${!selectedStudent.medicalInfo.allergy ? 'bg-gray-400 text-white' : 'text-gray-300'}`}>NÃO</button>
                           </div>
                           {selectedStudent.medicalInfo.allergy && <textarea className="w-full p-3 border border-red-100 rounded-xl text-xs uppercase font-bold text-red-700" value={selectedStudent.medicalInfo.allergyDetail} onChange={e => setSelectedStudent({...selectedStudent, medicalInfo: {...selectedStudent.medicalInfo, allergyDetail: e.target.value.toUpperCase()}})} />}
                         </div>
                      ) : (
                        <p className={`text-xs font-black leading-relaxed tracking-tight ${selectedStudent.medicalInfo.allergy ? 'text-red-600 uppercase' : 'text-gray-300 uppercase italic'}`}>
                          {selectedStudent.medicalInfo.allergy ? selectedStudent.medicalInfo.allergyDetail : 'NENHUMA DECLARADA'}
                        </p>
                      )}
                    </div>

                    {/* Doenças / Restrições / PCD */}
                    <div className="bg-gray-50/50 p-6 rounded-[2rem] border border-gray-100 space-y-6">
                      <div className="space-y-4">
                         <div className="flex flex-col gap-4">
                           <div>
                             <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">DOENÇAS PRÉ-EXISTENTES</label>
                             {editMode ? (
                               <textarea className="w-full p-3 border border-gray-100 rounded-xl text-xs uppercase font-bold" value={selectedStudent.medicalInfo.preExistingDiseaseDetail} onChange={e => setSelectedStudent({...selectedStudent, medicalInfo: {...selectedStudent.medicalInfo, preExistingDiseaseDetail: e.target.value.toUpperCase(), preExistingDisease: e.target.value !== ''}})} />
                             ) : (
                               <p className={`text-xs font-black ${selectedStudent.medicalInfo.preExistingDisease ? 'text-red-500' : 'text-gray-300 italic uppercase'}`}>{selectedStudent.medicalInfo.preExistingDisease ? selectedStudent.medicalInfo.preExistingDiseaseDetail : 'NÃO'}</p>
                             )}
                           </div>
                           <div>
                             <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">RESTRIÇÃO ALIMENTAR</label>
                             {editMode ? (
                               <textarea className="w-full p-3 border border-gray-100 rounded-xl text-xs uppercase font-bold" value={selectedStudent.medicalInfo.foodRestrictionDetail} onChange={e => setSelectedStudent({...selectedStudent, medicalInfo: {...selectedStudent.medicalInfo, foodRestrictionDetail: e.target.value.toUpperCase(), foodRestriction: e.target.value !== ''}})} />
                             ) : (
                               <p className={`text-xs font-black ${selectedStudent.medicalInfo.foodRestriction ? 'text-orange-600' : 'text-gray-300 italic uppercase'}`}>{selectedStudent.medicalInfo.foodRestriction ? selectedStudent.medicalInfo.foodRestrictionDetail : 'NÃO'}</p>
                             )}
                           </div>
                         </div>
                      </div>
                      
                      <div className={`p-5 rounded-2xl border transition-all ${selectedStudent.medicalInfo.isPCD ? 'bg-green-50 border-green-100' : 'bg-white border-gray-100'}`}>
                        <div className="flex items-center justify-between mb-3">
                          <label className={`text-[9px] font-black uppercase tracking-widest ${selectedStudent.medicalInfo.isPCD ? 'text-green-600' : 'text-gray-400'}`}>CONDIÇÃO PCD</label>
                          {selectedStudent.medicalInfo.isPCD && <ShieldCheck size={14} className="text-green-400" />}
                        </div>
                        {editMode ? (
                           <textarea className="w-full p-3 border border-green-100 rounded-xl text-xs uppercase font-bold" placeholder="Especifique se for PCD..." value={selectedStudent.medicalInfo.isPCDDetail} onChange={e => setSelectedStudent({...selectedStudent, medicalInfo: {...selectedStudent.medicalInfo, isPCDDetail: e.target.value.toUpperCase(), isPCD: e.target.value !== ''}})} />
                        ) : (
                          <p className={`text-xs font-black tracking-tight ${selectedStudent.medicalInfo.isPCD ? 'text-[#134a22] uppercase' : 'text-gray-300 uppercase italic'}`}>
                            {selectedStudent.medicalInfo.isPCD ? selectedStudent.medicalInfo.isPCDDetail : 'NÃO INFORMADO'}
                          </p>
                        )}
                      </div>

                      {selectedStudent.medicalInfo.behavioralObservations && !editMode && (
                        <div className="space-y-2 pt-2">
                           <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">OBSERVAÇÕES ADICIONAIS</label>
                           <p className="text-[11px] font-bold text-gray-500 leading-relaxed italic">{selectedStudent.medicalInfo.behavioralObservations}</p>
                        </div>
                      )}
                    </div>

                    {!editMode && (
                      <div className="pt-8">
                        <button 
                          type="button" 
                          onClick={() => setViewingContract(true)}
                          className="w-full bg-gray-50 text-gray-600 border border-gray-100 py-6 rounded-[1.5rem] font-black text-[10px] uppercase tracking-[0.2em] flex items-center justify-center gap-4 hover:bg-[#134a22] hover:text-white transition-all shadow-sm shadow-black/5"
                        >
                          <FileText size={18} /> VER CONTRATO ASSINADO
                        </button>
                      </div>
                    )}

                    {editMode && (
                      <div className="pt-8">
                        <button type="submit" className="w-full bg-blue-600 text-white py-6 rounded-[1.5rem] font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-blue-700 transition-all shadow-xl shadow-blue-600/20">
                          <Save size={20} /> SALVAR ALTERAÇÕES
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Visualização do Contrato Assinado - DOCUMENTO COMPLETO */}
      {selectedStudent && viewingContract && (
        <div className="fixed inset-0 bg-gray-50/95 z-[150] overflow-y-auto flex flex-col animate-in slide-in-from-bottom-10 duration-500">
           <div className="bg-[#134a22] text-white p-6 md:px-12 flex items-center justify-between sticky top-0 z-[160] shadow-xl no-print">
              <div className="flex items-center gap-4">
                 <button onClick={() => setViewingContract(false)} className="hover:bg-white/10 p-2 rounded-xl transition-all">
                    <ArrowLeft size={24} />
                 </button>
                 <div className="w-px h-6 bg-white/20" />
                 <h3 className="font-black text-sm md:text-xl uppercase tracking-widest">Visualizando Contrato: {selectedStudent.name}</h3>
              </div>
              <button 
                onClick={handleDownloadPDF} 
                className="bg-white text-[#134a22] px-6 py-2.5 rounded-full font-black text-[10px] uppercase tracking-widest hover:bg-gray-100 transition-all flex items-center gap-2 shadow-lg"
              >
                <Download size={16} /> BAIXAR PDF
              </button>
           </div>

           <div className="max-w-5xl mx-auto w-full py-16 px-6 space-y-12" id="printable-contract" ref={contractRef}>
              <div className="bg-white rounded-[4rem] p-12 md:p-20 shadow-2xl border border-gray-100 relative overflow-hidden space-y-16">
                 {/* Marca d'água */}
                 <div className="absolute top-24 right-24 w-64 h-64 opacity-[0.03] pointer-events-none rotate-12">
                    <img src="https://i.ibb.co/KcvPwB4h/patitour-2026-01-26-T090205-198.png" className="w-full h-full object-contain" alt="watermark" />
                 </div>

                 {/* Cabeçalho do Documento */}
                 <div className="flex flex-col md:flex-row justify-between items-start gap-10">
                    <div className="space-y-2 border-l-8 border-[#134a22] pl-10">
                       <h1 className="text-4xl md:text-5xl font-black text-[#134a22] uppercase tracking-tighter leading-none">{trip.title}</h1>
                       <p className="text-xl md:text-2xl font-bold text-gray-400 uppercase tracking-tight">{trip.school}</p>
                    </div>
                    <div className="text-right md:text-right">
                       <img src="https://i.ibb.co/KcvPwB4h/patitour-2026-01-26-T090205-198.png" className="h-16 ml-auto mb-2" alt="Patitour Logo" />
                       <p className="text-[10px] font-black text-gray-300 uppercase tracking-widest">Documento Digital Autenticado</p>
                    </div>
                 </div>

                 {/* Grade de Dados Pessoais */}
                 <div className="grid grid-cols-1 md:flex-row gap-x-16 gap-y-12 border-y border-gray-50 py-12">
                    <div className="space-y-10">
                       <div className="space-y-4">
                          <p className="text-[10px] font-black text-gray-300 uppercase tracking-[0.4em]">Passageiro (Aluno)</p>
                          <div className="space-y-1">
                            <p className="text-3xl font-black text-gray-800 uppercase tracking-tight leading-tight">{selectedStudent.name}</p>
                            <p className="text-sm font-bold text-gray-500 uppercase tracking-wider">CPF: {selectedStudent.cpf} | RG: {selectedStudent.rg}</p>
                            <p className="text-sm font-bold text-gray-500 uppercase tracking-wider">Nascimento: {selectedStudent.birthDate} | Turma: {selectedStudent.selectedClass}</p>
                          </div>
                       </div>
                       <div className="space-y-4 pt-6 border-t border-gray-50">
                          <p className="text-[10px] font-black text-gray-300 uppercase tracking-[0.4em]">Responsável Legal</p>
                          <div className="space-y-2">
                            <p className="text-2xl font-black text-gray-800 uppercase tracking-tight leading-tight">{selectedStudent.legalGuardian.name}</p>
                            <p className="text-sm font-bold text-gray-500 uppercase tracking-wider">CPF: {selectedStudent.legalGuardian.cpf} | {selectedStudent.legalGuardian.phone}</p>
                            <p className="text-sm font-medium text-gray-400 lowercase italic">{selectedStudent.legalGuardian.email}</p>
                            <p className="text-xs font-bold text-gray-400 uppercase italic leading-relaxed">{selectedStudent.legalGuardian.address}</p>
                          </div>
                       </div>
                    </div>

                    <div className="space-y-10">
                       <div className="space-y-4">
                          <p className="text-[10px] font-black text-gray-300 uppercase tracking-[0.4em]">Responsável Financeiro</p>
                          <div className="space-y-1">
                            <p className="text-2xl font-black text-gray-800 uppercase tracking-tight leading-tight">{selectedStudent.financialGuardian.name}</p>
                            <p className="text-sm font-bold text-gray-500 uppercase tracking-wider">CPF: {selectedStudent.financialGuardian.cpf}</p>
                          </div>
                       </div>
                       <div className="space-y-6 pt-6 border-t border-gray-50">
                          <p className="text-[10px] font-black text-gray-300 uppercase tracking-[0.4em]">Ficha Médica</p>
                          <div className="bg-gray-50/50 p-8 rounded-[2.5rem] border border-gray-100 space-y-4 text-xs font-bold text-gray-600 shadow-inner">
                             <div>
                               <span className="text-gray-300 uppercase tracking-widest text-[9px] block mb-1">Alergias:</span> 
                               <span className={selectedStudent.medicalInfo.allergy ? 'text-red-600 uppercase font-black' : 'text-gray-400'}>{selectedStudent.medicalInfo.allergy ? selectedStudent.medicalInfo.allergyDetail : 'NÃO DECLARADA'}</span>
                             </div>
                             <div className="h-px bg-gray-100" />
                             <div>
                               <span className="text-gray-300 uppercase tracking-widest text-[9px] block mb-1">Doenças:</span> 
                               <span className={selectedStudent.medicalInfo.preExistingDisease ? 'text-red-500 font-black' : 'text-gray-400'}>{selectedStudent.medicalInfo.preExistingDisease ? selectedStudent.medicalInfo.preExistingDiseaseDetail : 'NÃO'}</span>
                             </div>
                             <div className="h-px bg-gray-100" />
                             <div>
                               <span className="text-gray-300 uppercase tracking-widest text-[9px] block mb-1">PCD:</span> 
                               <span className={selectedStudent.medicalInfo.isPCD ? 'text-green-600 font-black' : 'text-gray-400'}>{selectedStudent.medicalInfo.isPCD ? selectedStudent.medicalInfo.isPCDDetail : 'NÃO'}</span>
                             </div>
                          </div>
                       </div>
                    </div>
                 </div>

                 {/* Seção Itinerário e Inclusões */}
                 <div className="space-y-12">
                   <div className="flex items-center gap-4 bg-gray-50/50 p-10 rounded-[3rem] border border-gray-100">
                     <div className="grid grid-cols-1 md:flex-row gap-12 w-full">
                        <div className="flex items-start gap-5">
                          <Calendar size={28} className="text-[#134a22] mt-1" />
                          <div>
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Data da Viagem</p>
                            <p className="text-3xl font-black text-gray-800">{trip.date}</p>
                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{trip.departureTime} às {trip.returnTime}</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-5">
                          <MapPin size={28} className="text-[#134a22] mt-1" />
                          <div>
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Destino</p>
                            <p className="text-3xl font-black text-gray-800 uppercase tracking-tighter">{trip.destination}</p>
                            <p className="text-xs font-black text-[#134a22] uppercase tracking-widest mt-1">Realização Patitour</p>
                          </div>
                        </div>
                     </div>
                   </div>

                   <div className="space-y-12">
                     <div className="space-y-6">
                       <div className="flex items-center gap-3"><ClipboardList size={22} className="text-[#134a22]" /><h5 className="text-[11px] font-black text-[#134a22] uppercase tracking-[0.2em]">Serviços Inclusos</h5></div>
                       <div className="bg-white p-8 border-l-4 border-gray-100 text-[13px] font-medium italic text-gray-500 leading-relaxed whitespace-pre-line shadow-sm rounded-r-3xl">
                         {trip.details.items}
                       </div>
                     </div>

                     {trip.details.food && (
                       <div className="space-y-6">
                         <div className="flex items-center gap-3"><Utensils size={22} className="text-[#134a22]" /><h5 className="text-[11px] font-black text-[#134a22] uppercase tracking-[0.2em]">Alimentação</h5></div>
                         <div className="bg-white p-8 border-l-4 border-gray-100 text-[13px] font-medium italic text-gray-500 leading-relaxed whitespace-pre-line shadow-sm rounded-r-3xl">
                           {trip.details.food}
                         </div>
                       </div>
                     )}

                     {trip.details.activities && (
                       <div className="space-y-6">
                         <div className="flex items-center gap-3"><MapIcon size={22} className="text-[#134a22]" /><h5 className="text-[11px] font-black text-[#134a22] uppercase tracking-[0.2em]">Atividades</h5></div>
                         <div className="bg-white p-8 border-l-4 border-gray-100 text-[13px] font-medium italic text-gray-500 leading-relaxed whitespace-pre-line shadow-sm rounded-r-3xl">
                           {trip.details.activities}
                         </div>
                       </div>
                     )}
                   </div>
                 </div>

                 {/* Alertas de Pagamento - Ocultos para STAFF se solicitado esconder valores */}
                 {isAdmin && (
                   <div className="grid grid-cols-1 md:flex-row gap-6 pt-10">
                      <div className="bg-[#f0f9f2] p-8 rounded-[2.5rem] border border-[#d4edda] flex items-start gap-4 shadow-sm">
                         <AlertTriangle size={20} className="text-[#134a22] shrink-0" />
                         <p className="text-xs font-black text-[#134a22] leading-relaxed">
                           O compromisso com a vaga se confirma com o pagamento da primeira parcela até o vencimento. Após esse prazo, a vaga fica sujeita à disponibilidade.
                         </p>
                      </div>
                      <div className="bg-[#f0f7f9] p-8 rounded-[2.5rem] border border-[#d4e9f2] flex items-start gap-4 shadow-sm">
                         <Clock size={20} className="text-[#1e4a5f] shrink-0" />
                         <p className="text-xs font-black text-[#1e4a5f] leading-relaxed">
                           Pagamento À VISTA (valor integral) deve ser efetuado obrigatoriamente na data de vencimento da primeira parcela.
                         </p>
                      </div>
                   </div>
                 )}

                 {/* Cláusulas Contratuais */}
                 <div className="space-y-16 py-16 border-t border-gray-50">
                   <h3 className="text-center font-black text-gray-300 text-[10px] tracking-[0.8em] uppercase mb-16">TERMOS E CLÁUSULAS CONTRATUAIS</h3>
                   {[
                     { id: 'cancellation', title: 'POLÍTICA DE CANCELAMENTO', content: trip.clauses.cancellation },
                     { id: 'payment', title: 'CONDIÇÕES DE PAGAMENTO', content: trip.clauses.payment, hide: !isAdmin },
                     { id: 'pcd', title: 'POLÍTICA PCD', content: trip.clauses.pcd },
                     { id: 'documentation', title: 'DOCUMENTAÇÃO NECESSÁRIA', content: trip.clauses.documentation },
                     { id: 'general', title: 'REGRAS GERAIS E CONDUTA', content: trip.clauses.general },
                   ].filter(c => !c.hide).map(clause => (
                     <div key={clause.id} className="space-y-6">
                        <div className="bg-gray-50 px-8 py-2.5 rounded-full w-fit text-[10px] font-black text-gray-400 uppercase tracking-widest">{clause.title}</div>
                        <div className="border-l-4 border-gray-100 pl-8 text-[13px] font-medium italic text-gray-400 leading-relaxed whitespace-pre-line">{clause.content}</div>
                        <div className="flex items-center gap-3 text-[#134a22] font-black text-[10px] uppercase tracking-widest pl-8">
                           <CheckCircle2 size={14} /> CIÊNCIA E ACEITE CONFIRMADOS PELO RESPONSÁVEL
                        </div>
                     </div>
                   ))}
                 </div>

                 {/* Assinatura Final */}
                 <div className="pt-20 border-t-2 border-dashed border-gray-100 text-center space-y-10">
                    <div className="space-y-3">
                       <p className="text-[11px] font-black text-[#134a22] uppercase tracking-[0.8em]">ASSINATURA DIGITAL VALIDADA</p>
                       <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em] italic">Assinado eletronicamente em {selectedStudent.signedAt}</p>
                    </div>
                    
                    <div className="bg-white p-12 rounded-[4rem] border-2 border-dashed border-gray-100 max-w-2xl mx-auto shadow-inner relative group">
                       <img src={selectedStudent.signature} alt="Assinatura" className="max-h-40 mx-auto mix-blend-multiply transition-all group-hover:scale-105" />
                       <div className="absolute inset-x-20 bottom-10 h-px bg-gray-300/40" />
                    </div>

                    <div className="space-y-2">
                       <p className="font-black text-gray-800 uppercase text-2xl tracking-tighter leading-none">{selectedStudent.legalGuardian.name}</p>
                       <p className="text-[11px] font-black text-gray-400 uppercase tracking-[0.5em]">RESPONSÁVEL LEGAL • CPF {selectedStudent.legalGuardian.cpf}</p>
                    </div>

                    <div className="pt-10 flex flex-col items-center gap-4 opacity-30">
                       <img src="https://i.ibb.co/KcvPwB4h/patitour-2026-01-26-T090205-198.png" className="h-10 grayscale" alt="logo final" />
                       <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.8em]">PATITOUR TURISMO PEDAGÓGICO • 2026</p>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default ManageStudents;
