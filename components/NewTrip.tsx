
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Trip, Installment, TripClauses, TripDetails } from '../types';
import { DEFAULT_CLAUSES, DEFAULT_DETAILS } from '../constants';
import { maskDate, maskTime, maskCurrency, parseCurrency } from '../utils';
import { Save, ArrowLeft, RotateCcw, Plus, Trash2, Tag, Loader2 } from 'lucide-react';
import { db } from '../firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

interface NewTripProps {
  onSave: (trip: Trip) => void;
  trips?: Trip[];
}

const NewTrip: React.FC<NewTripProps> = ({ onSave, trips }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [isSaving, setIsSaving] = useState(false);
  
  // Basic Info
  const [title, setTitle] = useState('');
  const [school, setSchool] = useState('');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState('');
  const [departureTime, setDepartureTime] = useState('');
  const [returnTime, setReturnTime] = useState('');
  const [year, setYear] = useState('2026');

  // Financial & Classes
  const [totalPrice, setTotalPrice] = useState<string>('0,00');
  const [asaasLink, setAsaasLink] = useState('');
  const [installments, setInstallments] = useState<Installment[]>([]);
  const [newDueDate, setNewDueDate] = useState('');
  const [newValue, setNewValue] = useState<string>('0,00');
  const [classes, setClasses] = useState<string[]>([]);
  const [newClass, setNewClass] = useState('');

  // Details & Clauses
  const [details, setDetails] = useState<TripDetails>(DEFAULT_DETAILS);
  const [clauses, setClauses] = useState<TripClauses>(DEFAULT_CLAUSES);

  // Carregar dados iniciais (Edição ou Padrões do Firebase)
  useEffect(() => {
    const loadData = async () => {
      if (id && trips) {
        const trip = trips.find(t => t.id === id);
        if (trip) {
          setTitle(trip.title);
          setSchool(trip.school);
          setDestination(trip.destination);
          setDate(trip.date);
          setDepartureTime(trip.departureTime);
          setReturnTime(trip.returnTime);
          setTotalPrice(trip.totalPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 }));
          setAsaasLink(trip.asaasLink);
          setInstallments(trip.installments);
          setClasses(trip.authorizedClasses);
          setDetails(trip.details);
          setClauses(trip.clauses);
          setYear(trip.year);
        }
      } else {
        // Se for NOVA VIAGEM, busca as últimas configurações editadas no Firebase
        const configDoc = await getDoc(doc(db, 'settings', 'trip_defaults'));
        if (configDoc.exists()) {
          const data = configDoc.data();
          if (data.details) setDetails(data.details);
          if (data.clauses) setClauses(data.clauses);
        }
      }
    };
    loadData();
  }, [id, trips]);

  const addInstallment = () => {
    if (newDueDate && newValue !== '0,00') {
      setInstallments([...installments, { 
        id: Date.now().toString(), 
        dueDate: newDueDate, 
        value: parseCurrency(newValue) 
      }]);
      setNewDueDate('');
      setNewValue('0,00');
    }
  };

  const removeInstallment = (id: string) => {
    setInstallments(installments.filter(i => i.id !== id));
  };

  const addClass = () => {
    if (newClass && !classes.includes(newClass)) {
      setClasses([...classes, newClass]);
      setNewClass('');
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    const extractedYear = date.split('/').pop() || year;
    
    const tripData: Trip = {
      id: id || Date.now().toString(),
      title,
      school,
      destination,
      date,
      departureTime,
      returnTime,
      totalPrice: parseCurrency(totalPrice),
      asaasLink,
      installments,
      authorizedClasses: classes,
      details,
      clauses,
      year: extractedYear.length === 4 ? extractedYear : '2026'
    };

    // Salva a viagem no Firebase
    await onSave(tripData);

    // Salva estas configurações como o "novo padrão" para futuras viagens
    await setDoc(doc(db, 'settings', 'trip_defaults'), {
      details,
      clauses
    });

    setIsSaving(false);
    navigate('/dashboard');
  };

  const SectionTitle = ({ number, title }: { number: string, title: string }) => (
    <div className="flex items-center gap-3 mb-8">
      <span className="bg-[#134a22] text-white w-10 h-10 rounded-2xl flex items-center justify-center font-black text-sm shadow-lg shadow-green-900/10">{number}</span>
      <h3 className="text-xl font-black text-gray-800 uppercase tracking-tight">{title}</h3>
    </div>
  );

  const EditableBox: React.FC<{ 
    label: string, 
    value: string, 
    onChange: (val: string) => void, 
    onReset: () => void,
    placeholder?: string,
    className?: string
  }> = ({ 
    label, 
    value, 
    onChange, 
    onReset,
    placeholder,
    className = ""
  }) => (
    <div className={`mb-10 p-8 bg-gray-50/50 rounded-[2rem] border border-gray-100 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{label}</label>
        <button 
          onClick={onReset}
          className="text-[10px] font-black text-[#134a22] hover:underline flex items-center gap-1 transition-colors uppercase"
        >
          <RotateCcw size={12} /> Restaurar Padrão Original
        </button>
      </div>
      <textarea 
        className="w-full min-h-[140px] p-6 bg-white border border-gray-200 rounded-3xl focus:ring-1 focus:ring-[#134a22] focus:outline-none text-gray-700 text-sm leading-relaxed shadow-inner"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <header className="bg-white border-b border-gray-100 p-4 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <button onClick={() => navigate('/dashboard')} className="flex items-center gap-2 text-gray-400 hover:text-[#134a22] font-black text-[10px] uppercase tracking-[0.2em] transition-all">
            <ArrowLeft size={18} /> VOLTAR
          </button>
          <h2 className="text-xl font-black text-[#134a22] uppercase tracking-widest">{id ? 'EDITAR VIAGEM' : 'CADASTRAR ROTEIRO'}</h2>
          <div className="w-20"></div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto mt-12 px-4">
        <div className="bg-white rounded-[3rem] p-10 shadow-sm border border-gray-50 mb-10">
          <SectionTitle number="01" title="INFORMAÇÕES DO ROTEIRO" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="md:col-span-2">
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ml-2">TÍTULO DA VIAGEM</label>
              <input 
                className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-1 focus:ring-[#134a22] outline-none font-bold uppercase" 
                placeholder="Ex: ESTUDO DO MEIO - 2 ANOS" 
                value={title} 
                onChange={(e) => setTitle(e.target.value)} 
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ml-2">ESCOLA / INSTITUIÇÃO</label>
              <input className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-1 focus:ring-[#134a22] outline-none font-bold uppercase" placeholder="Ex: SESI 085" value={school} onChange={(e) => setSchool(e.target.value)} />
            </div>
            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ml-2">DESTINO / CIDADE</label>
              <input className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-1 focus:ring-[#134a22] outline-none font-bold uppercase" placeholder="Ex: TERRA DE GIGANTES" value={destination} onChange={(e) => setDestination(e.target.value)} />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ml-2">DATA</label>
                <input type="text" placeholder="DD/MM/AAAA" className="w-full px-4 py-4 bg-gray-50 border border-gray-100 rounded-2xl text-sm font-bold" value={date} onChange={e => setDate(maskDate(e.target.value))} />
              </div>
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ml-2">SAÍDA</label>
                <input type="text" placeholder="00:00" className="w-full px-4 py-4 bg-gray-50 border border-gray-100 rounded-2xl text-sm font-bold" value={departureTime} onChange={e => setDepartureTime(maskTime(e.target.value))} />
              </div>
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ml-2">RETORNO</label>
                <input type="text" placeholder="00:00" className="w-full px-4 py-4 bg-gray-50 border border-gray-100 rounded-2xl text-sm font-bold" value={returnTime} onChange={e => setReturnTime(maskTime(e.target.value))} />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-[3rem] p-10 shadow-sm border border-gray-50 mb-10">
          <SectionTitle number="02" title="VALORES E TURMAS" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ml-2">PREÇO TOTAL DA VIAGEM</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-5 flex items-center text-[#134a22] font-black">R$</span>
                <input 
                  type="text"
                  className="w-full pl-14 pr-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-1 focus:ring-[#134a22] outline-none font-black text-xl text-[#134a22]"
                  value={totalPrice}
                  onChange={(e) => setTotalPrice(maskCurrency(e.target.value))}
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ml-2">LINK ASAAS (PAGAMENTO)</label>
              <input className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-1 focus:ring-[#134a22] outline-none font-bold text-xs" placeholder="https://asaas.com/c/..." value={asaasLink} onChange={(e) => setAsaasLink(e.target.value)} />
            </div>
          </div>

          <div className="bg-gray-50/50 p-8 rounded-[2rem] mb-10 border border-gray-100">
            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-6 ml-2">CRONOGRAMA DE PARCELAMENTO</label>
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              <input type="text" placeholder="Data (DD/MM/AAAA)" className="flex-1 px-5 py-3 bg-white border border-gray-200 rounded-xl focus:ring-1 focus:ring-[#134a22] outline-none font-bold text-sm" value={newDueDate} onChange={(e) => setNewDueDate(maskDate(e.target.value))} />
              <div className="relative w-full sm:w-40">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 font-bold text-xs">R$</span>
                <input type="text" className="w-full pl-9 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-1 focus:ring-[#134a22] outline-none font-black text-sm text-[#134a22]" value={newValue} onChange={(e) => setNewValue(maskCurrency(e.target.value))} />
              </div>
              <button onClick={addInstallment} className="bg-[#134a22] text-white px-6 py-3 rounded-xl font-black text-[10px] hover:bg-[#0d3318] transition-all flex items-center gap-2 uppercase tracking-widest shadow-lg shadow-green-900/10">
                <Plus size={16} /> ADICIONAR
              </button>
            </div>
            <div className="space-y-3">
              {installments.map((inst, idx) => (
                <div key={inst.id} className="bg-white p-4 rounded-2xl border border-gray-100 flex items-center justify-between shadow-sm">
                  <span className="text-xs font-black text-gray-400 uppercase tracking-widest">{idx + 1}ª PARCELA: <span className="text-gray-700 ml-2">{inst.dueDate}</span></span>
                  <div className="flex items-center gap-6">
                    <span className="font-black text-[#134a22]">R$ {inst.value.toFixed(2).replace('.', ',')}</span>
                    <button onClick={() => removeInstallment(inst.id)} className="text-red-200 hover:text-red-500 transition-colors p-1"><Trash2 size={16} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ml-2">TURMAS AUTORIZADAS</label>
            <div className="flex gap-3 mb-6">
              <input className="flex-1 px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-1 focus:ring-[#134a22] outline-none font-bold uppercase" placeholder="Ex: 5º ANO A" value={newClass} onChange={(e) => setNewClass(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && addClass()} />
              <button onClick={addClass} className="bg-[#134a22] text-white px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-[#0d3318]">INCLUIR</button>
            </div>
            <div className="flex flex-wrap gap-3">
              {classes.map(c => (
                <span key={c} className="bg-green-50 text-[#134a22] border border-green-100 px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-3">
                  <Tag size={12} /> {c}
                  <button onClick={() => setClasses(classes.filter(item => item !== c))} className="text-red-300 hover:text-red-500">×</button>
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-[3rem] p-10 shadow-sm border border-gray-50 mb-10">
          <SectionTitle number="03" title="ROTEIRO E ATIVIDADES" />
          
          <EditableBox 
            label="ITENS INCLUSOS NO CONTRATO"
            value={details.items}
            onChange={(val) => setDetails({ ...details, items: val })}
            onReset={() => setDetails({ ...details, items: DEFAULT_DETAILS.items })}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <EditableBox 
              label="ALIMENTAÇÃO (SE NECESSÁRIO)"
              value={details.food}
              onChange={(val) => setDetails({ ...details, food: val })}
              onReset={() => setDetails({ ...details, food: '' })}
              placeholder="Vazio por padrão (não aparecerá se não preenchido)"
            />
            <EditableBox 
              label="ATIVIDADES (SE NECESSÁRIO)"
              value={details.activities}
              onChange={(val) => setDetails({ ...details, activities: val })}
              onReset={() => setDetails({ ...details, activities: '' })}
              placeholder="Vazio por padrão (não aparecerá se não preenchido)"
            />
          </div>
        </div>

        <div className="bg-white rounded-[3rem] p-10 shadow-sm border border-gray-50 mb-16">
          <SectionTitle number="04" title="CLÁUSULAS CONTRATUAIS" />
          
          <div className="space-y-2">
            {[
              { k: 'payment', l: 'PAGAMENTO & VAGAS' },
              { k: 'cancellation', l: 'POLÍTICA DE CANCELAMENTO' },
              { k: 'pcd', l: 'POLÍTICA PCD' },
              { k: 'general', l: 'REGRAS GERAIS' },
              { k: 'documentation', l: 'DOCUMENTAÇÃO' }
            ].map(clause => (
              <EditableBox 
                key={clause.k}
                label={`CLÁUSULA: ${clause.l}`}
                value={(clauses as any)[clause.k]}
                onChange={(val) => setClauses({ ...clauses, [clause.k as keyof TripClauses]: val })}
                onReset={() => setClauses({ ...clauses, [clause.k as keyof TripClauses]: (DEFAULT_CLAUSES as any)[clause.k] })}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <button onClick={() => navigate('/dashboard')} className="text-gray-400 font-black hover:text-gray-600 transition-all uppercase text-[10px] tracking-[0.3em] px-4">DESCARTAR ALTERAÇÕES</button>
          <button 
            onClick={handleSave}
            disabled={isSaving}
            className="bg-[#134a22] text-white flex items-center gap-4 px-16 py-6 rounded-[2rem] font-black text-lg hover:bg-[#0d3318] transition-all shadow-2xl shadow-green-900/20 active:scale-95 uppercase tracking-widest disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="animate-spin" size={24} /> : <Save size={24} />}
            {id ? 'ATUALIZAR VIAGEM' : 'SALVAR E PUBLICAR'}
          </button>
        </div>
      </main>
    </div>
  );
};

export default NewTrip;
