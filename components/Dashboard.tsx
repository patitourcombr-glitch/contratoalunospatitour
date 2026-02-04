
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserRole, Trip, Student } from '../types';
import ContractPublic from './ContractPublic';
import { Plus, Search, LogOut, MapPin, Trash2, Edit, Eye, X, ChevronDown, ChevronUp, Share2, Download } from 'lucide-react';

interface DashboardProps {
  role: UserRole;
  onLogout: () => void;
  trips: Trip[];
  students: Student[];
  onDeleteTrip: (id: string) => void;
  onAddStudent: (student: Student) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ role, onLogout, trips, students, onDeleteTrip, onAddStudent }) => {
  const navigate = useNavigate();
  const [yearFilter, setYearFilter] = useState('2026');
  const [searchTerm, setSearchTerm] = useState('');
  const [simulatingTripId, setSimulatingTripId] = useState<string | null>(null);
  const [expandedTripId, setExpandedTripId] = useState<string | null>(null);
  const [printingTrip, setPrintingTrip] = useState<Trip | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  // Filtro Dinâmico de Anos: Identifica anos nas viagens e garante 2026 como base
  const availableYears = Array.from(new Set([
    '2026',
    ...trips.map(t => t.year)
  ]))
  .filter(y => parseInt(y) >= 2026) // Começa a partir de 2026 como solicitado
  .sort((a, b) => b.localeCompare(a));

  const filteredTrips = trips.filter(t => {
    const matchesYear = t.year === yearFilter;
    const cleanSearch = searchTerm.replace(/\D/g, '');
    const matchesSearch = !searchTerm || students.some(s => {
      if (s.tripId !== t.id) return false;
      const nameMatch = s.name.toLowerCase().includes(searchTerm.toLowerCase());
      const cpfMatch = cleanSearch && s.cpf.replace(/\D/g, '').includes(cleanSearch);
      return nameMatch || cpfMatch;
    });
    return matchesYear && matchesSearch;
  });

  const getContractUrl = (tripId: string) => `${window.location.origin}/#/contrato/${tripId}`;

  const handleCopyLink = (tripId: string) => {
    navigator.clipboard.writeText(getContractUrl(tripId));
    alert('Link do WhatsApp copiado!');
  };

  const handleSimulate = (tripId: string) => {
    setSimulatingTripId(tripId);
  };

  const toggleExpand = (tripId: string) => {
    setExpandedTripId(expandedTripId === tripId ? null : tripId);
  };

  const handleDownloadQRCode = async (trip: Trip) => {
    setIsDownloading(true);
    
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setIsDownloading(false);
      return;
    }

    // Proporções para uma imagem de alta qualidade
    canvas.width = 1200;
    canvas.height = 1600;

    const loadImage = (url: string): Promise<HTMLImageElement> => {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = url;
      });
    };

    try {
      // Fundo Branco
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const logoUrl = 'https://i.ibb.co/KcvPwB4h/patitour-2026-01-26-T090205-198.png';
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=800x800&data=${encodeURIComponent(getContractUrl(trip.id))}`;

      const [logo, qrcode] = await Promise.all([
        loadImage(logoUrl),
        loadImage(qrUrl)
      ]);

      // Desenhar Logotipo Centralizado
      const logoWidth = 400;
      const logoHeight = (logo.height / logo.width) * logoWidth;
      ctx.drawImage(logo, (canvas.width - logoWidth) / 2, 100, logoWidth, logoHeight);

      // Desenhar QR Code Centralizado
      const qrSize = 650;
      ctx.drawImage(qrcode, (canvas.width - qrSize) / 2, 500, qrSize, qrSize);

      // Caixa de Informações Inferior
      const boxMargin = 100;
      const boxY = 1220;
      const boxWidth = canvas.width - (boxMargin * 2);
      const boxHeight = 280;
      const borderRadius = 60;

      // Helper para retângulo arredondado
      const drawRoundedRect = (x: number, y: number, w: number, h: number, r: number) => {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
        ctx.fill();
      };

      ctx.fillStyle = '#f9f9f9';
      drawRoundedRect(boxMargin, boxY, boxWidth, boxHeight, borderRadius);

      // Texto na Caixa
      ctx.textAlign = 'center';
      
      // Escola
      ctx.fillStyle = '#134a22';
      ctx.font = '900 48px Inter, sans-serif';
      ctx.fillText(trip.school.toUpperCase(), canvas.width / 2, boxY + 80);

      // Destino
      ctx.fillStyle = '#6b7280';
      ctx.font = '900 24px Inter, sans-serif';
      ctx.fillText(`DESTINO: ${trip.destination.toUpperCase()}`, canvas.width / 2, boxY + 140);

      // Data e Turmas
      ctx.font = '700 20px Inter, sans-serif';
      ctx.fillText(`DATA: ${trip.date} • TURMAS: ${trip.authorizedClasses.join(', ').toUpperCase()}`, canvas.width / 2, boxY + 185);

      // Chamada para Ação
      ctx.fillStyle = '#134a22';
      ctx.font = '900 18px Inter, sans-serif';
      ctx.fillText('ESCANEIE PARA ASSINAR O CONTRATO', canvas.width / 2, boxY + 245);

      // Download da Imagem Final
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `QR_CODE_PATITOUR_${trip.school.replace(/\s+/g, '_')}.png`;
      link.click();
    } catch (error) {
      console.error(error);
      alert("Erro ao gerar a imagem completa do QR Code. Tente novamente.");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20 relative">
      {printingTrip && (
        <div className="fixed inset-0 z-[120] bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white w-full max-w-[450px] rounded-[3rem] p-8 shadow-2xl relative overflow-hidden flex flex-col items-center">
            <button 
              onClick={() => setPrintingTrip(null)}
              className="absolute top-6 right-6 p-2 text-gray-400 hover:text-red-500 transition-colors"
            >
              <X size={24} />
            </button>

            <div className="mb-10 mt-4">
              <img 
                src="https://i.ibb.co/KcvPwB4h/patitour-2026-01-26-T090205-198.png" 
                alt="Patitour" 
                className="h-28 object-contain"
              />
            </div>

            <div className="p-4 bg-white border-8 border-gray-50 rounded-[2.5rem] shadow-inner mb-10">
              <img 
                src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(getContractUrl(printingTrip.id))}`} 
                alt="QR Code" 
                className="w-56 h-56" 
              />
            </div>

            <div className="w-full bg-gray-50 rounded-[2rem] p-8 text-center space-y-3 border border-gray-100">
              <h4 className="text-xl font-black text-[#134a22] uppercase tracking-tight">{printingTrip.school}</h4>
              <p className="text-[11px] font-black text-gray-500 uppercase tracking-[0.1em]">DESTINO: {printingTrip.destination}</p>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">DATA: {printingTrip.date} • TURMAS: {printingTrip.authorizedClasses.join(', ')}</p>
              <div className="pt-2">
                <p className="text-[10px] font-black text-[#134a22] uppercase tracking-[0.3em] bg-green-100/50 py-2 rounded-full">ESCANEIE PARA ASSINAR O CONTRATO</p>
              </div>
            </div>

            <button 
              onClick={() => handleDownloadQRCode(printingTrip)}
              disabled={isDownloading}
              className="mt-8 bg-[#134a22] text-white w-full py-5 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-[#0d3318] transition-all flex items-center justify-center gap-3 disabled:opacity-50"
            >
              <Download size={20} /> {isDownloading ? 'GERANDO IMAGEM...' : 'BAIXAR IMAGEM (QR CODE)'}
            </button>
          </div>
        </div>
      )}

      {simulatingTripId && (
        <div className="fixed inset-0 z-[100] bg-gray-50 overflow-y-auto">
          <div className="sticky top-0 z-[110] bg-[#134a22] p-4 text-white flex items-center justify-between shadow-xl">
             <div className="flex items-center gap-3">
               <span className="bg-orange-500 text-white px-3 py-1 rounded-full text-[10px] font-black uppercase animate-pulse">Modo Simulação Ativo</span>
               <p className="text-xs font-bold opacity-80 hidden md:block">Você está testando a visão do pai para este roteiro.</p>
             </div>
             <button 
               onClick={() => setSimulatingTripId(null)}
               className="bg-white/20 hover:bg-white/40 px-6 py-2 rounded-xl flex items-center gap-2 font-black text-xs uppercase transition-all"
             >
               <X size={18} /> FECHAR SIMULAÇÃO
             </button>
          </div>
          <div className="pt-4">
             <ContractPublic trips={trips} onAddStudent={onAddStudent} mockTripId={simulatingTripId} />
          </div>
        </div>
      )}

      <header className="bg-[#134a22] text-white p-4 shadow-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img 
              src="https://i.ibb.co/KcvPwB4h/patitour-2026-01-26-T090205-198.png" 
              alt="Patitour" 
              className="h-12 invert brightness-0"
            />
            <div className="w-px h-8 bg-white/10 hidden md:block" />
            <h1 className="text-xl font-black tracking-tight hidden md:block uppercase">GESTÃO PATITOUR</h1>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-right hidden sm:block">
              <p className="text-[10px] font-bold opacity-60 uppercase">ACESSO ATIVO</p>
              <p className="font-bold text-sm">{role === UserRole.ADMIN ? 'Administrador' : 'Equipe Staff'}</p>
            </div>
            <button onClick={onLogout} className="flex items-center gap-2 bg-white/10 hover:bg-white/20 px-4 py-2 rounded-xl transition-all border border-white/10">
              <LogOut size={18} />
              <span className="font-bold text-sm uppercase">SAIR</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto mt-10 px-4">
        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-gray-100 mb-10">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <h2 className="text-3xl font-black text-gray-800 uppercase tracking-tight">MINHAS VIAGENS</h2>
              <p className="text-gray-400 font-medium text-sm mt-1">Gestão centralizada de roteiros e adesões</p>
            </div>
            <div className="flex flex-col md:flex-row gap-4 w-full md:w-auto">
               <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 px-5 py-3 rounded-2xl">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">ANO:</span>
                <select 
                  value={yearFilter} 
                  onChange={(e) => setYearFilter(e.target.value)} 
                  className="bg-transparent font-black text-[#134a22] focus:outline-none text-sm cursor-pointer"
                >
                  {availableYears.map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>
              {role === UserRole.ADMIN && (
                <button onClick={() => navigate('/nova-viagem')} className="bg-[#134a22] text-white flex items-center justify-center gap-3 px-8 py-3 rounded-2xl font-black text-sm hover:bg-[#0d3318] transition-all shadow-xl shadow-green-900/20 uppercase tracking-widest">
                  <Plus size={20} /> NOVA VIAGEM
                </button>
              )}
            </div>
          </div>
          
          <div className="mt-8 relative">
            <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-300">
              <Search size={20} />
            </span>
            <input 
              type="text"
              placeholder="Pesquisar Aluno por nome ou CPF..."
              className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-1 focus:ring-[#134a22] font-medium"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between px-6">
            <h3 className="font-black text-gray-400 text-[10px] uppercase tracking-[0.3em]">LISTAGEM DE ROTEIROS</h3>
            <div className="flex items-center gap-2 text-[10px] font-bold text-gray-300 uppercase tracking-widest">
              <Share2 size={12} /> ORDENADO POR DATA (PRÓXIMAS PRIMEIRO)
            </div>
          </div>

          {filteredTrips.length === 0 ? (
            <div className="bg-white p-20 text-center rounded-[3rem] border-4 border-dashed border-gray-100">
              <p className="text-gray-300 font-black uppercase tracking-widest">Nenhuma viagem encontrada para {yearFilter}</p>
            </div>
          ) : (
            filteredTrips.map(trip => {
              const tripStudents = students.filter(s => s.tripId === trip.id);
              const isExpanded = expandedTripId === trip.id;
              const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(getContractUrl(trip.id))}`;
              
              return (
                <div key={trip.id} className="bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden transition-all duration-300">
                  <div className="p-6 md:p-8 flex items-center gap-4 md:gap-8 flex-wrap lg:flex-nowrap">
                    <div className="space-y-1 w-full lg:w-32">
                      <p className="text-[10px] font-black text-gray-300 uppercase tracking-widest">DATA</p>
                      <p className="font-black text-gray-700 text-sm whitespace-nowrap">{trip.date}</p>
                    </div>

                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[#134a22] font-black text-[9px] bg-green-50 px-2 py-0.5 rounded-lg uppercase border border-green-100 tracking-widest">#{trip.id.substring(0, 6).toUpperCase()}</span>
                        <span className="text-gray-400 font-bold text-[10px] uppercase tracking-widest">{trip.school}</span>
                      </div>
                      <h4 className="text-lg font-black text-gray-800 uppercase tracking-tight leading-tight">{trip.title}</h4>
                    </div>

                    <div className="flex items-center gap-3 w-full lg:w-auto">
                      <div className="flex items-center gap-3">
                         <MapPin size={18} className="text-[#134a22] shrink-0" />
                         <div className="space-y-0.5">
                            <p className="text-[9px] font-black text-gray-300 uppercase tracking-widest">DESTINO</p>
                            <p className="text-xs font-bold text-gray-600 uppercase leading-none">{trip.destination}</p>
                         </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-8 w-full lg:w-auto justify-between lg:justify-end">
                      <div className="space-y-0.5 text-right">
                         <p className="text-[9px] font-black text-gray-300 uppercase tracking-widest">ADESÃO</p>
                         <p className="text-xl font-black text-gray-800 leading-none">
                            {tripStudents.filter(s => s.status === 'PAGO').length} <span className="text-gray-300 font-bold mx-0.5">/</span> <span className="text-gray-400 font-bold text-base">{tripStudents.length}</span>
                         </p>
                      </div>
                      <button 
                        onClick={() => toggleExpand(trip.id)}
                        className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${isExpanded ? 'bg-[#134a22] text-white' : 'bg-gray-50 text-gray-400 hover:bg-gray-100'}`}
                      >
                        {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="bg-gray-50/30 border-t border-gray-100 p-6 md:p-10 animate-in slide-in-from-top-4 duration-300">
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="bg-white rounded-[2rem] p-6 border border-gray-100 flex flex-col items-center gap-6 shadow-sm">
                          <div className="p-4 bg-white border border-gray-50 rounded-2xl shadow-inner">
                            <img src={qrUrl} alt="QR Code" className="w-32 h-32" />
                            <p className="text-[9px] text-gray-300 font-bold text-center mt-2 break-all max-w-[128px] mx-auto">{getContractUrl(trip.id).substring(0, 30)}...</p>
                          </div>
                          <div className="w-full space-y-2">
                             <button 
                               onClick={() => setPrintingTrip(trip)}
                               className="w-full bg-gray-50 hover:bg-gray-100 border border-gray-100 text-[10px] font-black text-gray-500 py-3 rounded-xl flex items-center justify-center gap-2 uppercase tracking-[0.1em] transition-colors"
                             >
                               <Download size={14} /> BAIXAR QR CODE (ARTE)
                             </button>
                             <button onClick={() => handleCopyLink(trip.id)} className="w-full bg-white border border-gray-100 text-[10px] font-black text-gray-600 py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-green-50 hover:border-green-100 transition-all uppercase tracking-[0.1em]">
                               <Share2 size={14} /> COPIAR LINK WHATSAPP
                             </button>
                          </div>
                        </div>

                        <div className="flex flex-col justify-center gap-4">
                           <button 
                              onClick={() => navigate(`/gerenciar-alunos/${trip.id}`)}
                              className="w-full bg-[#134a22] text-white py-6 rounded-[1.5rem] font-black text-sm hover:bg-[#0d3318] transition-all shadow-xl shadow-green-900/10 uppercase tracking-widest"
                           >
                             GERENCIAR ALUNOS
                           </button>
                           <div className="flex gap-4">
                              <button 
                                 onClick={() => handleSimulate(trip.id)}
                                 className="flex-1 bg-white border border-gray-200 text-[10px] font-black text-gray-500 py-4 rounded-xl flex items-center justify-center gap-2 hover:bg-gray-100 transition-all uppercase tracking-widest"
                              >
                                <Eye size={16} /> SIMULAR
                              </button>
                              {role === UserRole.ADMIN && (
                                <button 
                                   onClick={() => navigate(`/editar-viagem/${trip.id}`)}
                                   className="flex-1 bg-white border border-gray-200 text-[10px] font-black text-gray-500 py-4 rounded-xl flex items-center justify-center gap-2 hover:bg-gray-100 transition-all uppercase tracking-widest"
                                >
                                  <Edit size={16} /> EDITAR
                                </button>
                              )}
                           </div>
                        </div>

                        <div className="bg-white rounded-[2rem] p-8 border border-gray-100 flex flex-col justify-between shadow-sm relative overflow-hidden">
                           <div className="space-y-6">
                              <div>
                                 <p className="text-[9px] font-black text-gray-300 uppercase tracking-[0.2em] mb-4">INFORMAÇÕES DO DIA</p>
                                 <div className="flex items-center gap-6">
                                    <div>
                                       <p className="text-[10px] font-black text-gray-400 uppercase mb-1">Início: <span className="text-gray-700 font-black">{trip.departureTime}</span></p>
                                    </div>
                                    <div className="w-px h-4 bg-gray-100" />
                                    <div>
                                       <p className="text-[10px] font-black text-gray-400 uppercase mb-1">Fim: <span className="text-gray-700 font-black">{trip.returnTime}</span></p>
                                    </div>
                                 </div>
                              </div>
                              <div>
                                 <p className="text-[10px] font-bold text-gray-400 italic">Turmas: {trip.authorizedClasses.join(', ')}</p>
                              </div>
                           </div>
                           
                           {role === UserRole.ADMIN && (
                              <div className="pt-8 mt-4 border-t border-gray-50 flex items-center justify-between">
                                 <button 
                                    onClick={() => window.confirm('Excluir este roteiro permanentemente?') && onDeleteTrip(trip.id)}
                                    className="text-red-300 hover:text-red-500 text-[10px] font-black uppercase flex items-center gap-2 transition-colors"
                                 >
                                    <Trash2 size={14} /> EXCLUIR ROTEIRO
                                 </button>
                              </div>
                           )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
