
import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Trip, Student, StudentMedicalInfo, GuardianInfo } from '../types';
import { maskCPF, maskPhone, maskDate, validateEmail, isValidCPF, isValidPhone, syncToGoogleSheets } from '../utils';
import { 
  CheckCircle2, 
  AlertTriangle, 
  ClipboardList, 
  Utensils, 
  Map as MapIcon, 
  ShieldCheck, 
  GraduationCap, 
  Repeat, 
  Smile, 
  MessageSquare,
  Check,
  RotateCcw,
  Download,
  Calendar,
  MapPin
} from 'lucide-react';

interface ContractPublicProps {
  trips: Trip[];
  onAddStudent: (student: Student) => void;
  mockTripId?: string | null;
}

/**
 * Função para remover acentos, símbolos e manter apenas letras, números e espaços.
 */
const cleanAlphanumeric = (str: string) => {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Remove acentos
    .replace(/[^a-zA-Z0-9\s]/g, ""); // Remove símbolos (mantém apenas letras, números e espaços)
};

const InputField = ({ label, value, onChange, placeholder, field, mask, touched, getFieldError, isText = false }: any) => {
  const hasError = getFieldError(field);
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value;
    if (isText) {
      val = cleanAlphanumeric(val).toUpperCase();
    }
    onChange(mask ? mask(val) : val);
  };

  return (
    <div className="space-y-1.5 md:space-y-3">
      <label className={`block text-[8px] md:text-[10px] font-black uppercase tracking-widest px-4 transition-colors ${hasError ? 'text-red-500' : 'text-gray-400'}`}>
        {label} {hasError && <span className="text-red-500 ml-1 md:ml-2">• OBRIGATÓRIO/INVÁLIDO</span>}
      </label>
      <input 
        className={`w-full px-5 py-3.5 md:px-10 md:py-6 bg-white border rounded-2xl md:rounded-[2rem] outline-none font-black text-base md:text-xl shadow-sm transition-all ${hasError ? 'border-red-500 ring-4 ring-red-50' : 'border-gray-200 focus:ring-4 focus:ring-[#134a22]/10 focus:border-[#134a22]'}`}
        placeholder={placeholder} 
        value={value} 
        onChange={handleInputChange}
        onBlur={() => touched && touched(field)}
      />
    </div>
  );
};

const SignaturePad: React.FC<{ onSave: (data: string) => void }> = ({ onSave }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const handleResize = () => {
      const parent = canvas.parentElement;
      if (parent) {
        const ratio = window.devicePixelRatio || 1;
        const width = parent.clientWidth;
        const height = 250;

        canvas.width = width * ratio;
        canvas.height = height * ratio;
        
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.scale(ratio, ratio);
        
        ctx.strokeStyle = '#1a1a1a';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const getPos = (e: any) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const startDrawing = (e: any) => {
    if (e.cancelable) e.preventDefault();
    setIsDrawing(true);
    const { x, y } = getPos(e);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.beginPath();
      ctx.moveTo(x, y);
    }
  };

  const draw = (e: any) => {
    if (!isDrawing) return;
    if (e.cancelable) e.preventDefault();
    const { x, y } = getPos(e);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  };

  const stopDrawing = (e: any) => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      onSave(canvas.toDataURL());
    }
  };

  const clear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    onSave('');
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl md:rounded-[2rem] border-2 border-dashed border-gray-200 relative overflow-hidden h-[220px] md:h-[250px] cursor-crosshair">
        <canvas 
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          className="absolute inset-0 w-full h-full touch-none"
          style={{ touchAction: 'none' }}
        />
        <button 
          type="button"
          onClick={clear}
          className="absolute bottom-4 right-4 text-[9px] md:text-[10px] font-black text-gray-400 hover:text-red-500 flex items-center gap-1 uppercase tracking-widest bg-white/80 px-4 py-2 rounded-full backdrop-blur-sm transition-all border border-gray-100"
        >
          <RotateCcw size={14} /> Limpar
        </button>
      </div>
    </div>
  );
};

const ContractPublic: React.FC<ContractPublicProps> = ({ trips, onAddStudent, mockTripId }) => {
  const { tripId } = useParams();
  const effectiveTripId = mockTripId || tripId;
  const trip = trips.find(t => t.id === effectiveTripId);
  const pdfRef = useRef<HTMLDivElement>(null);

  const [step, setStep] = useState(1);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  
  const [studentName, setStudentName] = useState('');
  const [studentCpf, setStudentCpf] = useState('');
  const [studentBirth, setStudentBirth] = useState('');
  const [studentRg, setStudentRg] = useState('');
  const [selectedClass, setSelectedClass] = useState('');

  const [medical, setMedical] = useState<StudentMedicalInfo>({
    preExistingDisease: false,
    preExistingDiseaseDetail: '',
    allergy: false,
    allergyDetail: '',
    foodRestriction: false,
    foodRestrictionDetail: '',
    isPCD: false,
    isPCDDetail: '',
    behavioralObservations: ''
  });

  const [legalGuardian, setLegalGuardian] = useState<GuardianInfo>({
    name: '',
    cpf: '',
    rg: '',
    phone: '',
    email: '',
    address: ''
  });

  const [financialGuardian, setFinancialGuardian] = useState({ name: '', cpf: '' });

  const [consents, setConsents] = useState({
    cancellation: false,
    payment: false,
    pcd: false,
    documentation: false,
    general: false
  });

  const [signatureData, setSignatureData] = useState('');
  const [signedDate, setSignedDate] = useState('');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  const handleDownloadPDF = () => {
    const element = pdfRef.current;
    if (!element || !studentName) return;
    
    const opt = {
      margin: 0,
      filename: `Contrato_Patitour_${studentName.replace(/\s+/g, '_')}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, logging: false, letterRendering: true },
      jsPDF: { unit: 'px', format: [element.offsetWidth, element.offsetHeight], orientation: 'portrait' }
    };

    // @ts-ignore
    html2pdf().from(element).set(opt).save();
  };

  const resetContract = () => {
    setStep(1);
    setStudentName('');
    setStudentCpf('');
    setStudentBirth('');
    setStudentRg('');
    setSelectedClass('');
    setMedical({
      preExistingDisease: false,
      preExistingDiseaseDetail: '',
      allergy: false,
      allergyDetail: '',
      foodRestriction: false,
      foodRestrictionDetail: '',
      isPCD: false,
      isPCDDetail: '',
      behavioralObservations: ''
    });
    setLegalGuardian({
      name: '',
      cpf: '',
      rg: '',
      phone: '',
      email: '',
      address: ''
    });
    setFinancialGuardian({ name: '', cpf: '' });
    setConsents({
      cancellation: false,
      payment: false,
      pcd: false,
      documentation: false,
      general: false
    });
    setSignatureData('');
    setTouched({});
  };

  if (!trip) return <div className="p-20 text-center font-black uppercase text-gray-300 tracking-widest">Viagem não encontrada.</div>;

  const isStepValid = () => {
    if (step === 2) {
      return (
        studentName.trim() !== '' &&
        isValidCPF(studentCpf) &&
        studentBirth.length === 10 &&
        studentRg.trim() !== '' &&
        selectedClass !== ''
      );
    }
    if (step === 3) {
      const diseaseOk = !medical.preExistingDisease || (medical.preExistingDisease && medical.preExistingDiseaseDetail.trim() !== '');
      const allergyOk = !medical.allergy || (medical.allergy && medical.allergyDetail.trim() !== '');
      const foodOk = !medical.foodRestriction || (medical.foodRestriction && medical.foodRestrictionDetail.trim() !== '');
      return diseaseOk && allergyOk && foodOk;
    }
    if (step === 4) {
      return (
        legalGuardian.name.trim() !== '' &&
        isValidCPF(legalGuardian.cpf) &&
        legalGuardian.rg.trim() !== '' &&
        isValidPhone(legalGuardian.phone) &&
        validateEmail(legalGuardian.email) &&
        legalGuardian.address.trim() !== '' &&
        financialGuardian.name.trim() !== '' &&
        isValidCPF(financialGuardian.cpf)
      );
    }
    if (step === 5) {
      return Object.values(consents).every(Boolean);
    }
    if (step === 6) {
      return signatureData.length > 0;
    }
    return true;
  };

  const getFieldError = (field: string) => {
    if (!touched[field]) return false;
    switch (field) {
      case 'studentName': return studentName.trim() === '';
      case 'studentCpf': return !isValidCPF(studentCpf);
      case 'studentBirth': return studentBirth.length < 10;
      case 'studentRg': return studentRg.trim() === '';
      case 'selectedClass': return selectedClass === '';
      case 'legalGuardian.name': return legalGuardian.name.trim() === '';
      case 'legalGuardian.cpf': return !isValidCPF(legalGuardian.cpf);
      case 'legalGuardian.rg': return legalGuardian.rg.trim() === '';
      case 'legalGuardian.phone': return !isValidPhone(legalGuardian.phone);
      case 'legalGuardian.email': return !validateEmail(legalGuardian.email);
      case 'legalGuardian.address': return legalGuardian.address.trim() === '';
      case 'financialGuardian.name': return financialGuardian.name.trim() === '';
      case 'financialGuardian.cpf': return !isValidCPF(financialGuardian.cpf);
      default: return false;
    }
  };

  const markTouched = (field: string) => setTouched(prev => ({ ...prev, [field]: true }));

  const nextStep = () => {
    const fieldsToTouch: any = {};
    if (step === 2) {
      ['studentName', 'studentCpf', 'studentBirth', 'studentRg', 'selectedClass'].forEach(f => fieldsToTouch[f] = true);
    } else if (step === 4) {
      ['legalGuardian.name', 'legalGuardian.cpf', 'legalGuardian.rg', 'legalGuardian.phone', 'legalGuardian.email', 'legalGuardian.address', 'financialGuardian.name', 'financialGuardian.cpf'].forEach(f => fieldsToTouch[f] = true);
    }
    setTouched(prev => ({ ...prev, ...fieldsToTouch }));

    if (isStepValid()) {
      setStep(step + 1);
    }
  };

  const prevStep = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleFinish = async () => {
    if (!signatureData) {
      alert('Por favor, assine o contrato no campo indicado.');
      return;
    }
    const dateStr = new Date().toLocaleDateString('pt-BR') + ' às ' + new Date().toLocaleTimeString('pt-BR');
    setSignedDate(dateStr);

    const newStudent: Student = {
      id: Date.now().toString(),
      tripId: trip.id,
      name: studentName,
      cpf: studentCpf,
      birthDate: studentBirth,
      rg: studentRg,
      selectedClass,
      medicalInfo: medical,
      legalGuardian,
      financialGuardian,
      signature: signatureData,
      status: 'PENDENTE',
      signedAt: dateStr
    };

    // 1. Salvar no Firebase
    await onAddStudent(newStudent);

    // 2. Sincronizar com Google Sheets
    const medicalDetails = [
      medical.allergy ? `ALERGIAS: ${medical.allergyDetail}` : '',
      medical.preExistingDisease ? `DOENÇAS: ${medical.preExistingDiseaseDetail}` : '',
      medical.foodRestriction ? `RESTRIÇÕES: ${medical.foodRestrictionDetail}` : '',
      medical.isPCD ? `PCD: ${medical.isPCDDetail}` : '',
      medical.behavioralObservations ? `OBS: ${medical.behavioralObservations}` : ''
    ].filter(Boolean).join(' | ');

    await syncToGoogleSheets({
      signedAt: dateStr,
      studentName: studentName,
      studentCpf: studentCpf,
      studentRg: studentRg,
      studentBirth: studentBirth,
      selectedClass: selectedClass,
      guardianName: legalGuardian.name,
      guardianCpf: legalGuardian.cpf,
      guardianPhone: legalGuardian.phone,
      status: 'PENDENTE',
      medical: {
        hasIssue: medical.preExistingDisease || medical.allergy || medical.foodRestriction || medical.isPCD,
        details: medicalDetails || 'NÃO'
      },
      financialCpf: financialGuardian.cpf,
      totalValue: trip.totalPrice,
      dueDate: trip.installments[0]?.dueDate || '',
      asaasLink: trip.asaasLink,
      tripTitle: trip.title
    });

    setStep(7);
  };

  return (
    <div className="min-h-screen bg-[#f9f9f9] flex flex-col items-center py-6 md:py-10 px-4">
      <div className="w-full max-w-4xl space-y-6 md:space-y-8">
        
        {step === 1 && (
          <div className="animate-in fade-in slide-in-from-bottom-10 duration-700 space-y-5 md:space-y-8">
            {/* Card de Cabeçalho - Compactado para Mobile */}
            <div className="bg-[#134a22] rounded-2xl md:rounded-[3.5rem] p-5 md:p-12 text-white shadow-2xl relative overflow-hidden">
              <div className="space-y-1 md:space-y-2 mb-4 md:mb-10">
                <h1 className="text-xl md:text-5xl font-black uppercase tracking-tight leading-tight">{trip.title}</h1>
                <p className="text-base md:text-2xl font-bold opacity-80 uppercase">{trip.school}</p>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 md:gap-x-6 gap-y-1 text-[8px] md:text-sm font-medium opacity-60 italic mb-5 md:mb-10">
                <p>Destino: {trip.destination}</p>
                <div className="w-1.5 h-1.5 bg-white/40 rounded-full hidden md:block" />
                <p>Realização: Patitour Turismo Pedagógico</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-6 mb-5 md:mb-10">
                <div className="bg-white/10 p-4 md:p-8 rounded-xl md:rounded-[2rem] border border-white/10 backdrop-blur-sm">
                  <p className="text-[7px] md:text-[10px] font-black uppercase opacity-60 mb-1 md:mb-3 tracking-widest">DATA DA VIAGEM</p>
                  <p className="text-lg md:text-4xl font-black">{trip.date}</p>
                </div>
                <div className="bg-white/10 p-4 md:p-8 rounded-xl md:rounded-[2rem] border border-white/10 backdrop-blur-sm">
                  <p className="text-[7px] md:text-[10px] font-black uppercase opacity-60 mb-1 md:mb-3 tracking-widest">HORÁRIO PREVISTO</p>
                  <p className="text-lg md:text-4xl font-black">{trip.departureTime} às {trip.returnTime}</p>
                </div>
              </div>
              <div className="bg-black/20 p-3 md:p-6 rounded-lg md:rounded-[1.5rem] flex items-center gap-2 md:gap-4 border border-white/5">
                <AlertTriangle size={14} className="text-orange-400 shrink-0 md:size-[24px]" />
                <p className="text-[7px] md:text-[11px] font-black uppercase tracking-widest leading-tight">
                  TOLERÂNCIA DE ESPERA NO EMBARQUE: 15 MINUTOS APÓS O HORÁRIO MARCADO.
                </p>
              </div>
            </div>

            <div className="bg-[#fff9f0] p-5 md:p-10 rounded-2xl md:rounded-[3rem] border border-[#f5e1c5] text-center shadow-sm">
              <p className="text-[10px] md:text-sm font-black text-[#855e2c] uppercase leading-relaxed tracking-tight">
                NÃO PREENCHA MAIS DE UMA VEZ ESTE CONTRATO, EXCETO SE VOCÊ TIVER MAIS DE UM FILHO. <br/>
                AO FINALIZAR ESTE CADASTRO VOCÊ SERÁ DIRECIONADO PARA PREENCHER O PRÓXIMO ALUNO.
              </p>
            </div>

            <div className="bg-white rounded-3xl md:rounded-[3rem] p-6 md:p-12 shadow-sm border border-gray-100">
              <h3 className="text-center font-black text-gray-400 text-[8px] md:text-[10px] tracking-[0.4em] uppercase mb-6 md:mb-12">Cronograma de Parcelamento</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-6 mb-6 md:mb-10">
                {trip.installments.map((inst, idx) => (
                  <div key={inst.id} className="bg-white p-5 md:p-8 rounded-2xl md:rounded-[2rem] border border-gray-100 flex items-center justify-between shadow-sm hover:border-gray-200 transition-colors">
                    <div className="space-y-0.5 md:space-y-1">
                      <p className="text-[8px] md:text-[10px] font-black text-gray-300 uppercase tracking-widest">{idx + 1}ª PARCELA</p>
                      <p className="text-base md:text-2xl font-black text-gray-700">{inst.dueDate}</p>
                    </div>
                    <p className="text-base md:text-2xl font-black text-gray-800">R$ {inst.value.toFixed(2).replace('.', ',')}</p>
                  </div>
                ))}
              </div>
              <div className="flex justify-center">
                <div className="bg-gray-50 px-8 py-5 md:px-12 md:py-8 rounded-2xl md:rounded-[2.5rem] border border-gray-100 text-center shadow-inner">
                  <p className="text-[8px] md:text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">VALOR TOTAL DA VIAGEM</p>
                  <p className="text-2xl md:text-4xl font-black text-gray-800 tracking-tighter">R$ {trip.totalPrice.toFixed(2).replace('.', ',')}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl md:rounded-[3rem] p-6 md:p-10 shadow-sm border border-gray-100 space-y-6 md:space-y-10">
              <div className="space-y-4 md:space-y-6">
                <div className="flex items-center gap-2 md:gap-3">
                  <ClipboardList size={16} className="text-[#134a22] md:size-[22px]" />
                  <h4 className="text-[9px] md:text-[12px] font-black text-[#134a22] uppercase tracking-[0.2em]">Serviços Inclusos</h4>
                </div>
                <div className="bg-gray-50/80 p-5 md:p-10 rounded-2xl md:rounded-[2.5rem] text-[10px] md:text-sm font-medium text-gray-500 leading-relaxed whitespace-pre-line border border-gray-50 shadow-inner italic">
                  {trip.details.items}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
                {trip.details.food && (
                  <div className="space-y-3 md:space-y-6">
                    <div className="flex items-center gap-2 md:gap-3">
                      <Utensils size={16} className="text-[#134a22] md:size-[22px]" />
                      <h4 className="text-[9px] md:text-[12px] font-black text-[#134a22] uppercase tracking-[0.2em]">Alimentação</h4>
                    </div>
                    <div className="bg-white p-5 md:p-8 rounded-2xl md:rounded-[2.5rem] text-[10px] md:text-[13px] font-medium text-gray-400 leading-relaxed whitespace-pre-line italic border border-gray-50">
                      {trip.details.food}
                    </div>
                  </div>
                )}
                {trip.details.activities && (
                  <div className="space-y-3 md:space-y-6">
                    <div className="flex items-center gap-2 md:gap-3">
                      <MapIcon size={16} className="text-[#134a22] md:size-[22px]" />
                      <h4 className="text-[9px] md:text-[12px] font-black text-[#134a22] uppercase tracking-[0.2em]">Atividades</h4>
                    </div>
                    <div className="bg-white p-5 md:p-8 rounded-2xl md:rounded-[2.5rem] text-[10px] md:text-[13px] font-medium text-gray-400 leading-relaxed whitespace-pre-line italic border border-gray-50">
                      {trip.details.activities}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* SEÇÃO: POR QUE ESCOLHER A PATITOUR? (Restauração dos 6 Cards) */}
            <div className="space-y-6 md:space-y-12 py-8 md:py-10">
              <h3 className="text-lg md:text-xl font-black text-[#134a22] uppercase tracking-tight text-center md:text-left">POR QUE ESCOLHER A PATITOUR?</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                {[
                  { icon: <CheckCircle2 size={20}/>, title: '+ 20 ANOS DE MERCADO', desc: 'Especializados em turismo pedagógico com mais de 20 anos de experiência.' },
                  { icon: <ShieldCheck size={20}/>, title: 'SEGURANÇA TOTAL', desc: 'Monitores treinados, primeiros socorros e seguro viagem individual.' },
                  { icon: <GraduationCap size={20}/>, title: 'PEDAGÓGICO REAL', desc: 'Roteiros desenhados como extensão da sala de aula (BNCC).' },
                  { icon: <Repeat size={20}/>, title: 'FROTA QUALIFICADA', desc: 'Transporte executivo vistoriado, com ar-condicionado e conforto.' },
                  { icon: <Smile size={20}/>, title: 'ZERO TRABALHO P/ ESCOLA', desc: 'Cuidamos dos agendamentos, financeiro e burocracia.' },
                  { icon: <MessageSquare size={20}/>, title: 'SUPORTE ÀS FAMÍLIAS', desc: 'Canal de atendimento direto para tirar dúvidas dos pais.' }
                ].map((item, idx) => (
                  <div key={idx} className="bg-white p-5 md:p-10 rounded-2xl md:rounded-[2.5rem] shadow-sm border border-gray-50 space-y-3 md:space-y-4 hover:shadow-md transition-shadow group">
                    <div className="bg-gray-100 w-12 h-12 md:w-14 md:h-14 rounded-xl md:rounded-2xl flex items-center justify-center text-[#134a22] transition-colors group-hover:bg-[#134a22]/5">
                      {item.icon}
                    </div>
                    <p className="text-[9px] md:text-[11px] font-black text-[#134a22] uppercase tracking-widest">{item.title}</p>
                    <p className="text-[10px] md:text-[12px] font-medium text-gray-400 leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            <button 
              onClick={nextStep} 
              className="w-full bg-[#1a331e] text-white py-5 md:py-10 rounded-full font-black text-base md:text-2xl hover:bg-[#134a22] transition-all shadow-2xl shadow-green-900/30 uppercase tracking-[0.2em] active:scale-[0.98]"
            >
              Iniciar Cadastro
            </button>
          </div>
        )}

        {[2, 3, 4].includes(step) && (
          <div className="bg-white rounded-3xl md:rounded-[4rem] shadow-2xl overflow-hidden border border-gray-100 p-6 md:p-12 animate-in fade-in slide-in-from-right-10 duration-500">
            <div className="flex gap-1.5 md:gap-2 mb-8 md:mb-12">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className={`h-1.5 md:h-2 flex-1 rounded-full transition-all duration-700 ${step >= i ? 'bg-[#134a22]' : 'bg-gray-100'}`} />
              ))}
            </div>

            {step === 2 && (
              <div className="space-y-6 md:space-y-10">
                <h2 className="text-xl md:text-4xl font-black text-[#134a22] uppercase tracking-tight leading-none">Dados do<br/>Aluno</h2>
                <div className="space-y-5 md:space-y-8 bg-gray-50 p-5 md:p-10 rounded-2xl md:rounded-[3rem] border border-gray-100">
                  <InputField label="NOME COMPLETO DO PASSAGEIRO" value={studentName} onChange={setStudentName} placeholder="APENAS LETRAS E NUMEROS" field="studentName" touched={markTouched} getFieldError={getFieldError} isText={true} />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-8">
                    <InputField label="CPF DO ALUNO" value={studentCpf} onChange={setStudentCpf} placeholder="000.000.000-00" field="studentCpf" mask={maskCPF} touched={markTouched} getFieldError={getFieldError} />
                    <InputField label="NASCIMENTO" value={studentBirth} onChange={setStudentBirth} placeholder="DD/MM/AAAA" field="studentBirth" mask={maskDate} touched={markTouched} getFieldError={getFieldError} />
                  </div>
                  <InputField label="REGISTRO GERAL (RG)" value={studentRg} onChange={setStudentRg} placeholder="RG" field="studentRg" touched={markTouched} getFieldError={getFieldError} isText={true} />
                  <div className="pt-4 md:pt-8 text-center">
                    <label className={`block text-[8px] md:text-[10px] font-black uppercase tracking-widest mb-4 md:mb-8 ${getFieldError('selectedClass') ? 'text-red-500' : 'text-gray-400'}`}>
                      SELECIONE A SALA / TURMA {getFieldError('selectedClass') && '• Obrigatório'}
                    </label>
                    <div className="flex flex-wrap gap-2 md:gap-4 justify-center">
                      {trip.authorizedClasses.map(c => (
                        <button 
                          key={c}
                          type="button"
                          onClick={() => { setSelectedClass(c); markTouched('selectedClass'); }}
                          className={`px-5 py-3 md:px-10 md:py-6 rounded-xl md:rounded-full font-black transition-all text-[10px] md:text-sm uppercase tracking-widest border-2 ${selectedClass === c ? 'bg-[#134a22] text-white border-[#134a22] shadow-xl' : 'bg-white text-gray-300 border-gray-100 hover:border-gray-200'} ${getFieldError('selectedClass') ? 'border-red-500' : ''}`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6 md:space-y-10">
                <h2 className="text-xl md:text-4xl font-black text-[#134a22] uppercase tracking-tight leading-none">Ficha de<br/>Saúde</h2>
                <div className="space-y-6 md:space-y-10 bg-gray-50 p-5 md:p-12 rounded-2xl md:rounded-[3rem] border border-gray-100 shadow-inner">
                  {[
                    { key: 'preExistingDisease', label: 'Possui doença pre-existente?' },
                    { key: 'allergy', label: 'Possui alguma alergia?' },
                    { key: 'foodRestriction', label: 'Possui restrição alimentar?' },
                    { key: 'isPCD', label: 'O aluno é PCD (Deficiência)?' }
                  ].map(q => {
                    const hasError = q.key !== 'isPCD' && medical[q.key as keyof StudentMedicalInfo] && (medical as any)[`${q.key}Detail`].trim() === '';
                    return (
                      <div key={q.key} className="space-y-2 md:space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 md:gap-6">
                          <label className={`text-[10px] md:text-[12px] font-black uppercase tracking-widest transition-colors ${hasError ? 'text-red-500' : 'text-gray-500'}`}>
                            {q.label} {hasError && <span className="ml-1">• ESPECIFIQUE</span>}
                          </label>
                          <div className={`flex p-1 rounded-full w-full sm:w-48 border ${hasError ? 'bg-red-50 border-red-200' : 'bg-gray-200 border-gray-300'}`}>
                            <button type="button" onClick={() => setMedical({ ...medical, [q.key]: true })} className={`flex-1 py-2 md:py-3 text-[9px] md:text-[11px] font-black rounded-full transition-all ${medical[q.key as keyof StudentMedicalInfo] === true ? 'bg-white text-[#134a22] shadow-lg' : 'text-gray-400'}`}>SIM</button>
                            <button type="button" onClick={() => setMedical({ ...medical, [q.key]: false })} className={`flex-1 py-2 md:py-3 text-[9px] md:text-[11px] font-black rounded-full transition-all ${medical[q.key as keyof StudentMedicalInfo] === false ? 'bg-white text-gray-400 shadow-lg' : 'text-gray-400'}`}>NÃO</button>
                          </div>
                        </div>
                        {medical[q.key as keyof StudentMedicalInfo] && (
                          <textarea 
                            className={`w-full px-5 py-3 md:px-8 md:py-6 bg-white border rounded-xl md:rounded-[2rem] focus:ring-2 focus:ring-[#134a22] outline-none text-[10px] md:text-sm font-black uppercase shadow-inner transition-all ${hasError ? 'border-red-500' : 'border-[#134a22]/30'}`} 
                            placeholder="Apenas letras e números..." 
                            value={(medical as any)[`${q.key}Detail`]} 
                            onChange={e => setMedical({ ...medical, [`${q.key}Detail`]: cleanAlphanumeric(e.target.value).toUpperCase() } as any)} 
                          />
                        )}
                      </div>
                    );
                  })}
                  <div className="space-y-2 md:space-y-4">
                    <label className="block text-[9px] md:text-[11px] font-black text-gray-400 uppercase tracking-widest px-4">OBSERVAÇÕES ADICIONAIS</label>
                    <textarea 
                      className="w-full h-24 md:h-40 px-5 py-3 md:px-8 md:py-6 bg-white border border-gray-200 rounded-xl md:rounded-[2.5rem] focus:ring-2 focus:ring-[#134a22] outline-none text-[10px] md:text-sm font-bold uppercase shadow-inner" 
                      placeholder="Letras e números apenas..." 
                      value={medical.behavioralObservations} 
                      onChange={e => setMedical({ ...medical, behavioralObservations: cleanAlphanumeric(e.target.value).toUpperCase() })} 
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-6 md:space-y-10">
                <h2 className="text-xl md:text-4xl font-black text-[#134a22] uppercase tracking-tight leading-none">Dados dos<br/>Responsáveis</h2>
                <div className="space-y-6 md:space-y-12 bg-gray-50 p-5 md:p-12 rounded-2xl md:rounded-[3.5rem] border border-gray-100">
                  <div className="space-y-5">
                    <div className="flex items-center gap-3"><span className="w-2 h-2 bg-[#134a22] rounded-full" /><h5 className="text-[9px] md:text-[11px] font-black text-[#134a22] uppercase tracking-[0.4em]">Responsável Legal</h5></div>
                    <InputField label="NOME COMPLETO" value={legalGuardian.name} onChange={(v: string) => setLegalGuardian({...legalGuardian, name: v})} placeholder="NOME" field="legalGuardian.name" touched={markTouched} getFieldError={getFieldError} isText={true} />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <InputField label="CPF" value={legalGuardian.cpf} onChange={(v: string) => setLegalGuardian({...legalGuardian, cpf: v})} placeholder="000.000.000-00" field="legalGuardian.cpf" mask={maskCPF} touched={markTouched} getFieldError={getFieldError} />
                      <InputField label="RG" value={legalGuardian.rg} onChange={(v: string) => setLegalGuardian({...legalGuardian, rg: v})} placeholder="RG" field="legalGuardian.rg" touched={markTouched} getFieldError={getFieldError} isText={true} />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <InputField label="WHATSAPP" value={legalGuardian.phone} onChange={(v: string) => setLegalGuardian({...legalGuardian, phone: v})} placeholder="(00) 00000-0000" field="legalGuardian.phone" mask={maskPhone} touched={markTouched} getFieldError={getFieldError} />
                      <InputField label="E-MAIL" value={legalGuardian.email} onChange={(v: string) => setLegalGuardian({...legalGuardian, email: v.toLowerCase()})} placeholder="seu@email.com" field="legalGuardian.email" touched={markTouched} getFieldError={getFieldError} />
                    </div>
                    <InputField label="ENDEREÇO COMPLETO" value={legalGuardian.address} onChange={(v: string) => setLegalGuardian({...legalGuardian, address: v})} placeholder="APENAS LETRAS E NUMEROS" field="legalGuardian.address" touched={markTouched} getFieldError={getFieldError} isText={true} />
                  </div>
                  <hr className="border-gray-200" />
                  
                  <div className="bg-[#f0f9f2] p-5 md:p-8 rounded-xl md:rounded-[2rem] border border-[#d4edda] flex items-start gap-3 md:gap-6 mb-4 md:mb-8">
                    <div className="bg-[#134a22] text-white w-7 h-7 md:w-10 md:h-10 rounded-full flex items-center justify-center shrink-0 font-black text-sm md:text-xl shadow-lg">!</div>
                    <div className="space-y-1.5 md:space-y-3">
                      <h5 className="text-[10px] md:text-[13px] font-black text-[#134a22] uppercase tracking-widest">DADOS FINANCEIROS</h5>
                      <p className="text-[10px] md:text-[13px] font-bold text-[#134a22]/80 leading-relaxed">
                        Atenção: Use os dados de quem pagará para localizarmos sua cobrança no sistema.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-5">
                    <div className="flex items-center gap-3"><span className="w-2 h-2 bg-orange-400 rounded-full" /><h5 className="text-[9px] md:text-[11px] font-black text-orange-400 uppercase tracking-[0.4em]">Responsável Financeiro</h5></div>
                    <InputField label="NOME DO PAGADOR" value={financialGuardian.name} onChange={(v: string) => setFinancialGuardian({...financialGuardian, name: v})} placeholder="NOME" field="financialGuardian.name" touched={markTouched} getFieldError={getFieldError} isText={true} />
                    <InputField label="CPF DO PAGADOR" value={financialGuardian.cpf} onChange={(v: string) => setFinancialGuardian({...financialGuardian, cpf: v})} placeholder="000.000.000-00" field="financialGuardian.cpf" mask={maskCPF} touched={markTouched} getFieldError={getFieldError} />
                  </div>
                </div>
              </div>
            )}

            <div className="mt-6 md:mt-16 flex flex-col sm:flex-row gap-3 md:gap-6">
              <button type="button" onClick={prevStep} className="flex-1 py-4 md:py-8 border-2 border-gray-200 rounded-full font-black text-[10px] md:text-sm text-gray-400 uppercase tracking-widest hover:bg-gray-50 transition-all">VOLTAR</button>
              <button 
                type="button"
                onClick={nextStep} 
                disabled={!isStepValid()}
                className="flex-[2] py-4 md:py-8 bg-[#134a22] text-white rounded-full font-black text-sm md:text-xl hover:bg-[#0d3318] transition-all shadow-xl shadow-green-900/30 uppercase tracking-widest disabled:opacity-50"
              >
                {step === 4 ? 'Confirmar Revisão' : 'Próxima Etapa'}
              </button>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="animate-in fade-in slide-in-from-bottom-10 duration-700 space-y-6 md:space-y-12 pb-24">
            <h2 className="text-xl md:text-4xl font-black text-[#134a22] uppercase tracking-tight text-center leading-none">Confirmação de Dados</h2>

            <div className="bg-[#f0f9f2] rounded-3xl md:rounded-[3.5rem] p-6 md:p-12 border border-[#d4edda] relative shadow-sm">
              <p className="text-[8px] font-black text-[#134a22] uppercase tracking-[0.4em] mb-6 md:mb-12 opacity-60">VERIFIQUE ANTES DE ASSINAR</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-16">
                <div className="space-y-5 md:space-y-8">
                  <div className="space-y-0.5">
                    <p className="text-[7px] md:text-[9px] font-black text-gray-400 uppercase tracking-widest">PASSAGEIRO (ALUNO)</p>
                    <p className="text-base md:text-xl font-black text-gray-800 uppercase leading-tight">{studentName}</p>
                    <p className="text-[9px] md:text-[11px] font-bold text-gray-500 uppercase tracking-wider">CPF: {studentCpf} | RG: {studentRg}</p>
                    <p className="text-[9px] md:text-[11px] font-bold text-gray-500 uppercase tracking-wider">{studentBirth} | {selectedClass}</p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[7px] md:text-[9px] font-black text-gray-400 uppercase tracking-widest">RESPONSÁVEL LEGAL</p>
                    <p className="text-base md:text-xl font-black text-gray-800 uppercase leading-tight">{legalGuardian.name}</p>
                    <p className="text-[9px] md:text-[11px] font-bold text-gray-500 uppercase tracking-wider">CPF: {legalGuardian.cpf} | {legalGuardian.phone}</p>
                  </div>
                </div>

                <div className="space-y-5 md:space-y-8">
                  <div className="space-y-0.5">
                    <p className="text-[7px] md:text-[9px] font-black text-gray-400 uppercase tracking-widest">FINANCEIRO</p>
                    <p className="text-base md:text-xl font-black text-gray-800 uppercase leading-tight">{financialGuardian.name}</p>
                    <p className="text-[9px] md:text-[11px] font-bold text-gray-500 uppercase">CPF: {financialGuardian.cpf}</p>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-[7px] md:text-[9px] font-black text-gray-400 uppercase tracking-widest">FICHA MÉDICA</p>
                    <div className="space-y-0.5 text-[9px] md:text-[11px] font-bold">
                      <p><span className="text-gray-400 uppercase">Alergias:</span> <span className={medical.allergy ? 'text-red-500' : 'text-gray-600'}>{medical.allergy ? 'SIM' : 'NÃO'}</span></p>
                      <p><span className="text-gray-400 uppercase">Doenças:</span> <span className={medical.preExistingDisease ? 'text-red-500' : 'text-gray-600'}>{medical.preExistingDisease ? 'SIM' : 'NÃO'}</span></p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {[
              { id: 'cancellation', title: 'CANCELAMENTO', content: trip.clauses.cancellation, label: 'POLÍTICA DE CANCELAMENTO' },
              { id: 'payment', title: 'PAGAMENTO', content: trip.clauses.payment, label: 'POLÍTICA DE PAGAMENTO' },
              { id: 'pcd', title: 'POLÍTICA PCD', content: trip.clauses.pcd, label: 'POLÍTICA PCD' },
              { id: 'documentation', title: 'DOCUMENTAÇÃO', content: trip.clauses.documentation, label: 'CIÊNCIA DA DOCUMENTAÇÃO' },
              { id: 'general', title: 'REGRAS GERAIS', content: trip.clauses.general, label: 'REGRAS GERAIS' },
            ].map(clause => (
              <div key={clause.id} className="bg-white rounded-2xl md:rounded-[3.5rem] p-5 md:p-12 border border-gray-100 shadow-sm space-y-5 md:space-y-10">
                 <div className="bg-gray-50 px-5 py-1.5 rounded-full w-fit text-[8px] md:text-[10px] font-black text-gray-400 uppercase tracking-widest">{clause.title}</div>
                 <div className="border-l-4 border-gray-100 pl-5 md:pl-8 text-[10px] md:text-[13px] font-medium italic text-gray-500 leading-relaxed whitespace-pre-line">{clause.content}</div>
                 <label className="flex items-center gap-3 md:gap-6 bg-gray-50 p-4 md:p-8 rounded-xl md:rounded-[2rem] border border-gray-100 cursor-pointer group hover:bg-white transition-all">
                    <div className={`w-7 h-7 md:w-10 md:h-10 rounded-lg border-2 flex items-center justify-center transition-all ${consents[clause.id as keyof typeof consents] ? 'bg-[#134a22] border-[#134a22] text-white' : 'bg-white border-gray-300'}`}>
                      {consents[clause.id as keyof typeof consents] && <Check size={16} className="md:size-[22px]" />}
                    </div>
                    <input type="checkbox" className="hidden" checked={consents[clause.id as keyof typeof consents]} onChange={() => setConsents({...consents, [clause.id]: !consents[clause.id as keyof typeof consents]})} />
                    <span className="text-[9px] md:text-[12px] font-black text-[#134a22] uppercase tracking-widest">LI E ESTOU CIENTE DA {clause.label}</span>
                 </label>
              </div>
            ))}

            <div className="flex flex-col sm:flex-row gap-3 md:gap-6">
               <button type="button" onClick={prevStep} className="flex-1 py-4 md:py-10 border-2 border-gray-200 rounded-full font-black text-[10px] md:text-sm text-gray-400 uppercase tracking-widest hover:bg-gray-100 transition-all">VOLTAR</button>
               <button 
                type="button"
                onClick={nextStep} 
                disabled={!isStepValid()}
                className="flex-[2] py-4 md:py-10 bg-[#1a331e] text-white rounded-full font-black text-sm md:text-xl hover:bg-[#134a22] shadow-2xl uppercase tracking-widest disabled:opacity-40 active:scale-95 transition-all"
               >
                 ASSINAR AGORA
               </button>
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="animate-in fade-in zoom-in duration-500 space-y-6 md:space-y-12 pb-24">
            <h2 className="text-2xl md:text-5 font-black text-[#134a22] uppercase tracking-tighter text-center leading-none">Assinatura Digital</h2>
            <div className="bg-white rounded-3xl md:rounded-[4rem] p-6 md:p-16 shadow-2xl border border-gray-100 text-center space-y-6 md:space-y-12">
               <p className="text-[8px] md:text-[11px] font-black text-gray-300 tracking-[0.6em] uppercase">ASSINE NO QUADRO ABAIXO</p>
               <div className="max-w-2xl mx-auto">
                 <SignaturePad onSave={setSignatureData} />
               </div>
               <p className="text-[9px] md:text-[12px] font-black text-orange-500 uppercase tracking-widest italic max-w-lg mx-auto leading-relaxed">
                 "Ao assinar, você confirma o aceite integral das cláusulas do contrato."
               </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 md:gap-6">
               <button type="button" onClick={prevStep} className="flex-1 py-4 md:py-10 border-2 border-gray-200 rounded-full font-black text-[10px] md:text-sm text-gray-400 uppercase tracking-widest transition-all hover:bg-gray-100">VOLTAR</button>
               <button 
                type="button"
                onClick={handleFinish} 
                disabled={!isStepValid()}
                className="flex-[2] py-4 md:py-10 bg-[#1a331e] text-white rounded-full font-black text-sm md:text-xl hover:bg-[#134a22] shadow-2xl uppercase tracking-widest transition-all disabled:opacity-40 active:scale-95"
               >
                 FINALIZAR CONTRATO
               </button>
            </div>
          </div>
        )}

        {step === 7 && (
          <div className="bg-white rounded-3xl md:rounded-[4.5rem] p-6 md:p-16 text-center animate-in zoom-in duration-700 shadow-2xl space-y-6 md:space-y-10 border border-gray-50">
            <div className="w-16 h-16 md:w-28 md:h-28 bg-[#e8f5e9] text-[#2e7d32] rounded-full flex items-center justify-center mx-auto shadow-inner border-4 border-white">
              <Check size={32} md:size={56} strokeWidth={4} />
            </div>
            
            <div className="space-y-2 md:space-y-4">
              <h2 className="text-xl md:text-5xl font-black text-[#232d3f] tracking-tighter leading-tight">CONTRATO RECEBIDO!</h2>
              <p className="text-gray-500 font-bold text-xs md:text-lg max-w-lg mx-auto leading-relaxed px-4">
                Os dados do aluno <span className="text-[#232d3f] font-black">{studentName}</span> foram registrados com sucesso. O PDF do contrato já está disponível para baixar.
              </p>
            </div>

            <div className="space-y-4 md:space-y-8 max-w-lg mx-auto w-full px-2">
              <button 
                type="button" 
                onClick={handleDownloadPDF}
                className="w-full bg-[#2d63ed] text-white py-5 md:py-8 rounded-2xl md:rounded-[1.8rem] font-black text-[10px] md:text-sm flex items-center justify-center gap-3 hover:bg-[#1e4dc9] transition-all uppercase tracking-widest shadow-xl shadow-blue-600/20"
              >
                <Download size={18} className="md:size-[22px]" /> BAIXAR MEU CONTRATO (PDF)
              </button>

              <div className="bg-[#f0f9f2] p-6 md:p-10 rounded-2xl md:rounded-[2.5rem] border border-[#d4edda] space-y-5 md:space-y-8">
                <div className="space-y-1">
                  <p className="font-black text-[#232d3f] uppercase text-lg md:text-2xl tracking-tight leading-tight">PAGAMENTO SEGURO</p>
                  <p className="text-[9px] md:text-[13px] text-[#2e7d32] font-black uppercase leading-tight">CLIQUE ABAIXO PARA REALIZAR O PAGAMENTO (BOLETO OU PIX).</p>
                </div>
                <a href={trip.asaasLink} target="_blank" rel="noreferrer" className="block w-full bg-[#134a22] text-white py-4 md:py-7 rounded-xl md:rounded-[1.5rem] font-black text-base md:text-xl hover:bg-[#0d3318] transition-all uppercase tracking-[0.15em] shadow-lg">
                  PAGAR AGORA
                </a>
              </div>

              {/* BOX DE AVISO ADICIONADO */}
              <div className="bg-[#fff9f0] p-6 rounded-2xl border border-[#f5e1c5] text-center shadow-sm">
                <p className="text-[10px] md:text-sm font-black text-[#855e2c] uppercase leading-relaxed tracking-tight">
                  ATENÇÃO: ANTES DE CADASTRAR O PRÓXIMO ALUNO, CONCLUA O PAGAMENTO DESTE CONTRATO PARA GARANTIR A VAGA.
                </p>
              </div>

              <button 
                type="button" 
                onClick={resetContract}
                className="w-full bg-[#232d3f] text-white py-5 md:py-8 rounded-xl md:rounded-[1.5rem] font-black text-[10px] md:text-sm hover:bg-[#1a212e] transition-all uppercase tracking-widest shadow-xl"
              >
                TENHO MAIS UM FILHO, VOLTAR AO INÍCIO
              </button>
            </div>
            
            <div style={{ position: 'absolute', left: '-9999px', top: 0 }}>
              <div ref={pdfRef} className="w-[800px] py-16 px-12 space-y-12 bg-white text-gray-900">
                <div className="bg-white p-16 border border-gray-100 relative overflow-hidden space-y-12">
                   <div className="flex flex-col md:flex-row justify-between items-start gap-10">
                      <div className="space-y-2 border-l-8 border-[#134a22] pl-10">
                         <h1 className="text-4xl font-black text-[#134a22] uppercase tracking-tighter leading-none">{trip.title}</h1>
                         <p className="text-xl font-bold text-gray-400 uppercase tracking-tight">{trip.school}</p>
                      </div>
                      <div className="text-right">
                         <img src="https://i.ibb.co/KcvPwB4h/patitour-2026-01-26-T090205-198.png" className="h-16 ml-auto mb-2" alt="Patitour Logo" />
                         <p className="text-[10px] font-black text-gray-300 uppercase tracking-widest">Documento Digital Autenticado</p>
                      </div>
                   </div>

                   <div className="grid grid-cols-2 gap-x-16 gap-y-12 border-y border-gray-50 py-12">
                      <div className="space-y-10">
                         <div className="space-y-2">
                            <p className="text-[10px] font-black text-gray-300 uppercase tracking-widest">Passageiro (Aluno)</p>
                            <p className="text-2xl font-black text-gray-800 uppercase tracking-tight leading-tight">{studentName}</p>
                            <p className="text-sm font-bold text-gray-500 uppercase">CPF: {studentCpf} | RG: {studentRg}</p>
                            <p className="text-sm font-bold text-gray-500 uppercase">Nascimento: {studentBirth} | Turma: {selectedClass}</p>
                         </div>
                         <div className="space-y-2">
                            <p className="text-[10px] font-black text-gray-300 uppercase tracking-widest">Responsável Legal</p>
                            <p className="text-2xl font-black text-gray-800 uppercase tracking-tight leading-tight">{legalGuardian.name}</p>
                            <p className="text-sm font-bold text-gray-500 uppercase">CPF: {legalGuardian.cpf} | {legalGuardian.phone}</p>
                            <p className="text-xs font-bold text-gray-400 italic">{legalGuardian.email}</p>
                            <p className="text-[10px] font-bold text-gray-400 uppercase italic leading-relaxed">{legalGuardian.address}</p>
                         </div>
                      </div>

                      <div className="space-y-10">
                         <div className="space-y-2">
                            <p className="text-[10px] font-black text-gray-300 uppercase tracking-widest">Responsável Financeiro</p>
                            <p className="text-2xl font-black text-gray-800 uppercase tracking-tight leading-tight">{financialGuardian.name}</p>
                            <p className="text-sm font-bold text-gray-500 uppercase">CPF: {financialGuardian.cpf}</p>
                         </div>
                         <div className="space-y-4">
                            <p className="text-[10px] font-black text-gray-300 uppercase tracking-widest">Ficha Médica</p>
                            <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100 space-y-2 text-xs font-bold text-gray-600">
                               <p><span className="text-gray-300 uppercase tracking-widest text-[9px] block">Alergias:</span> {medical.allergy ? medical.allergyDetail : 'NÃO DECLARADA'}</p>
                               <div className="h-px bg-gray-100 my-2" />
                               <p><span className="text-gray-300 uppercase tracking-widest text-[9px] block">Doenças:</span> {medical.preExistingDisease ? medical.preExistingDiseaseDetail : 'NÃO'}</p>
                               <div className="h-px bg-gray-100 my-2" />
                               <p><span className="text-gray-300 uppercase tracking-widest text-[9px] block">PCD:</span> {medical.isPCD ? medical.isPCDDetail : 'NÃO'}</p>
                            </div>
                         </div>
                      </div>
                   </div>

                   <div className="space-y-8">
                     <div className="grid grid-cols-2 gap-12">
                        <div className="flex items-start gap-4">
                          <Calendar size={24} className="text-[#134a22]" />
                          <div>
                            <p className="text-[10px] font-black text-gray-300 uppercase tracking-widest">Data da Viagem</p>
                            <p className="text-2xl font-black text-gray-800">{trip.date}</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-4">
                          <MapPin size={24} className="text-[#134a22]" />
                          <div>
                            <p className="text-[10px] font-black text-gray-300 uppercase tracking-widest">Destino</p>
                            <p className="text-2xl font-black text-gray-800 uppercase tracking-tight">{trip.destination}</p>
                          </div>
                        </div>
                     </div>

                     <div className="space-y-12 py-10">
                        <div className="space-y-4">
                           <h5 className="text-[11px] font-black text-[#134a22] uppercase tracking-[0.2em]">Serviços Inclusos</h5>
                           <div className="text-[12px] font-medium italic text-gray-500 leading-relaxed whitespace-pre-line border-l-4 border-gray-100 pl-8">{trip.details.items}</div>
                        </div>
                        {trip.details.food && (
                          <div className="space-y-4">
                             <h5 className="text-[11px] font-black text-[#134a22] uppercase tracking-[0.2em]">Alimentação</h5>
                             <div className="text-[12px] font-medium italic text-gray-500 leading-relaxed whitespace-pre-line border-l-4 border-gray-100 pl-8">{trip.details.food}</div>
                          </div>
                        )}
                        <div className="grid grid-cols-2 gap-6">
                           <div className="bg-[#f0f9f2] p-6 rounded-3xl border border-[#d4edda] text-[11px] font-black text-[#134a22]">Ciência: Vaga confirmada após o pagamento da 1ª parcela.</div>
                           <div className="bg-[#f0f7f9] p-6 rounded-3xl border border-[#d4e9f2] text-[11px] font-black text-[#1e4a5f]">Ciência: Pagamento à vista na data da 1ª parcela.</div>
                        </div>
                     </div>

                     <div className="space-y-12 py-12 border-t border-gray-50">
                        <h3 className="text-center font-black text-gray-300 text-[10px] tracking-[0.8em] uppercase mb-10">CLÁUSULAS CONTRATUAIS</h3>
                        {[
                          { t: 'POLÍTICA DE CANCELAMENTO', c: trip.clauses.cancellation },
                          { t: 'CONDIÇÕES DE PAGAMENTO', c: trip.clauses.payment },
                          { t: 'POLÍTICA PCD', c: trip.clauses.pcd },
                          { t: 'REGRAS GERAIS E CONDUTA', c: trip.clauses.general }
                        ].map(cl => (
                          <div key={cl.t} className="space-y-3">
                             <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest bg-gray-50 px-4 py-1.5 rounded-full w-fit">{cl.t}</p>
                             <p className="text-[11px] font-medium text-gray-500 leading-relaxed italic border-l-2 border-gray-100 pl-6">{cl.c}</p>
                          </div>
                        ))}
                     </div>

                     <div className="pt-20 border-t-2 border-dashed border-gray-100 text-center space-y-8">
                        <div className="space-y-1">
                           <p className="text-[11px] font-black text-[#134a22] uppercase tracking-[0.8em]">ASSINATURA DIGITAL VALIDADA</p>
                           <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest italic">Assinado em {signedDate}</p>
                        </div>
                        <div className="bg-white border-2 border-dashed border-gray-100 rounded-[2.5rem] p-8 max-w-lg mx-auto relative">
                           <img src={signatureData} alt="Assinatura" className="max-h-24 mx-auto mix-blend-multiply" />
                           <div className="absolute inset-x-12 bottom-6 h-px bg-gray-200" />
                        </div>
                        <p className="font-black text-gray-800 uppercase text-xl leading-none">{legalGuardian.name}</p>
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Responsável Legal • CPF {legalGuardian.cpf}</p>
                     </div>
                   </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <footer className="flex flex-col items-center gap-4 md:gap-8 text-gray-300 mt-6 md:mt-12 mb-20 md:mb-24 opacity-30 no-print">
        <img src="https://i.ibb.co/KcvPwB4h/patitour-2026-01-26-T090205-198.png" alt="Patitour" className="h-6 md:h-10 grayscale" />
        <p className="text-[7px] md:text-[11px] font-black uppercase tracking-[0.6em]">Patitour Turismo Pedagógico • 2026</p>
      </footer>
    </div>
  );
};

export default ContractPublic;
