import React, { useState } from 'react';
import { Heart, MapPin, Maximize, Bed, Bath, Car, Trees, ArrowUpRight, ChevronLeft, ChevronRight, Video, Play, Star, Flame, Instagram, Edit3, Trash2, ArrowUp, ArrowDown, Home, Image } from 'lucide-react';
import { Property } from '../types';
import { getAssetUrl, formatLocationName, isRecentlyUploadedActive } from '../lib/utils';
import { trackWhatsAppClick } from '../lib/analytics';

interface PropertyImagePlaceholderProps {
  title?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const PropertyImagePlaceholder: React.FC<PropertyImagePlaceholderProps> = ({ title, size = 'md' }) => {
  return (
    <div className="w-full h-full bg-zinc-50 border border-zinc-100 flex flex-col items-center justify-center p-4 text-center select-none relative animate-fade-in">
      <div className="absolute inset-0 bg-radial from-white to-zinc-50/40 opacity-50 pointer-events-none" />
      <div className="relative flex flex-col items-center max-w-[85%] space-y-2.5">
        {/* Elegant subtle home outline with clean border */}
        <div className="w-11 h-11 rounded-2xl bg-[#48A82D]/8 text-[#48A82D] flex items-center justify-center border border-[#48A82D]/15 shadow-2xs">
          <Home className="w-5 h-5" />
        </div>
        
        {/* Brand logo in full color */}
        <img 
          src={getAssetUrl('/mef-logo.png')} 
          alt="María Eugenia Fernández" 
          className={`${size === 'sm' ? 'h-9' : size === 'lg' ? 'h-14' : 'h-11'} w-auto object-contain`}
          onError={(e) => {
            e.currentTarget.src = getAssetUrl('/MEF_logo_svg.png');
          }}
        />
        
        <div className="space-y-0.5">
          <span className="text-[11px] font-black text-zinc-800 tracking-tight block uppercase">
            Fotografías en edición
          </span>
          <span className="text-[9px] text-zinc-500 max-w-[170px] leading-normal block">
            Próximamente disponible en el catálogo
          </span>
        </div>
      </div>
    </div>
  );
};


interface PropertyCardProps {
  property: Property;
  currency: 'USD' | 'ARS';
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onSelectProperty: (property: Property) => void;
  isAdmin?: boolean;
  onEditProperty?: (property: Property) => void;
  onDeleteProperty?: (id: string) => void;
  onMoveUpProperty?: (id: string) => void;
  onMoveDownProperty?: (id: string) => void;
}

export const PropertyCard: React.FC<PropertyCardProps> = ({
  property,
  currency,
  isFavorite,
  onToggleFavorite,
  onSelectProperty,
  isAdmin,
  onEditProperty,
  onDeleteProperty,
  onMoveUpProperty,
  onMoveDownProperty,
}) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [failedImageIndexes, setFailedImageIndexes] = useState<Record<number, boolean>>({});

  const nextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev + 1) % property.images.length);
  };

  const prevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev - 1 + property.images.length) % property.images.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX - touchEndX;
    if (Math.abs(diff) > 35) {
      if (diff > 0) {
        setCurrentImageIndex((prev) => (prev + 1) % property.images.length);
      } else {
        setCurrentImageIndex((prev) => (prev - 1 + property.images.length) % property.images.length);
      }
    }
    setTouchStartX(null);
  };

  const displayPrice = () => {
    if ((!property.priceARS || property.priceARS <= 0) && (!property.priceUSD || property.priceUSD <= 0)) {
      return 'Consultar';
    }
    if (property.priceARS && property.priceARS > 0) {
      return `$ ${property.priceARS.toLocaleString('es-AR')} ARS`;
    }
    if (currency === 'USD' && property.priceUSD > 0) {
      return `USD $${property.priceUSD.toLocaleString('en-US')}`;
    }
    const ars = property.priceARS || (property.priceUSD ? property.priceUSD * 1350 : 0);
    if (ars > 0) {
      return `$ ${ars.toLocaleString('es-AR')} ARS`;
    }
    return 'Consultar';
  };

  const getOperationBadgeColor = () => {
    switch (property.operation) {
      case 'VENTA':
        return 'bg-black text-white';
      case 'ALQUILER':
      case 'ALQUILER TEMPORAL':
        return 'bg-zinc-500 text-white';
      case 'LOTES':
        return 'bg-[#48A82D] text-white';
      default:
        return 'bg-black text-white';
    }
  };

  const isSold = property.statusBanner && property.statusBanner !== 'NINGUNA' && property.statusBanner.toLowerCase().includes('vendida');
  const isReserved = property.statusBanner && property.statusBanner !== 'NINGUNA' && property.statusBanner.toLowerCase().includes('reservada');

  return (
    <div className="group bg-white rounded-2xl overflow-hidden border border-zinc-200 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between">
      {/* CARD TOP IMAGE CONTAINER */}
      <div 
        className="relative aspect-4/3 overflow-hidden bg-zinc-100 cursor-pointer select-none" 
        onClick={() => onSelectProperty(property)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {!property.images || property.images.length === 0 || failedImageIndexes[currentImageIndex] ? (
          <PropertyImagePlaceholder size="sm" />
        ) : (
          <img
            src={property.images[currentImageIndex]}
            alt={property.title}
            referrerPolicy="no-referrer"
            loading="lazy"
            className={`w-full h-full object-cover transition-all duration-700 pointer-events-none group-hover:scale-105 ${
              isReserved
                ? 'sepia-[0.85] saturate-[1.7] brightness-[0.95] contrast-[1.02] group-hover:sepia-[0.35] group-hover:saturate-[1.2] group-hover:brightness-100'
                : isSold
                ? 'grayscale contrast-[1.05] brightness-90 group-hover:grayscale-[0.40] group-hover:brightness-95'
                : ''
            }`}
            onError={() => {
              setFailedImageIndexes((prev) => ({ ...prev, [currentImageIndex]: true }));
            }}
          />
        )}
        
        {/* Subtle Logo Watermark Overlay */}
        <div className="absolute bottom-3 right-3 pointer-events-none opacity-[0.4] z-10 w-12 h-12">
          <img src={getAssetUrl('/logo-white.png')} alt="" className="w-full h-full object-contain" />
        </div>

        {/* Cartel Colgado Institucional - Cartel Real de Inmobiliaria con Banda VENDIDA / RESERVADA */}
        {property.statusBanner && property.statusBanner !== 'NINGUNA' && (
          <div className="absolute inset-0 pointer-events-none z-20 flex flex-col items-center justify-start select-none animate-fade-in">
            {/* Soft tint vignette over the photo (yellowish for reserved, dark for sold/other) */}
            <div
              className={`absolute inset-0 pointer-events-none transition-opacity duration-700 ${
                isReserved ? 'bg-yellow-400/25 group-hover:bg-yellow-400/10' : 'bg-black/25'
              }`}
            />

            {/* Hanging Wires - Ultra-fine steel wire ("tipo alambre") */}
            <div className="relative flex justify-between w-[160px] sm:w-[190px] h-16 sm:h-20 pointer-events-none">
              {/* Left wire */}
              <div className="relative w-px h-full bg-gradient-to-b from-zinc-200 via-zinc-400 to-zinc-600 shadow-[0_0_1px_rgba(0,0,0,0.8)]">
                {/* Top hanging hook / anchor */}
                <div className="absolute -top-0.5 -left-[3px] w-2 h-1 rounded-b-xs bg-zinc-400 border border-zinc-600 shadow-xs" />
              </div>
              {/* Right wire */}
              <div className="relative w-px h-full bg-gradient-to-b from-zinc-200 via-zinc-400 to-zinc-600 shadow-[0_0_1px_rgba(0,0,0,0.8)]">
                {/* Top hanging hook / anchor */}
                <div className="absolute -top-0.5 -left-[3px] w-2 h-1 rounded-b-xs bg-zinc-400 border border-zinc-600 shadow-xs" />
              </div>
            </div>

            {/* Hanging Plaque Container */}
            <div className="relative -mt-1 transform -rotate-1 group-hover:rotate-0 transition-transform duration-500 drop-shadow-[0_16px_25px_rgba(0,0,0,0.85)]">
              {/* Plaque Board: Solid Institutional Green Pleno with Inner Framing Line */}
              <div className="bg-[#48A82D] rounded-xl overflow-hidden shadow-2xl flex flex-col items-center text-center w-[210px] sm:w-[240px] border-2 border-white/90">
                
                {/* Top Section: Verde Institucional con Logo Oficial MEF y Líneas del Logo */}
                <div className="relative w-full pt-2.5 pb-2 px-3 flex flex-col items-center justify-center bg-[#48A82D]">
                  {/* Corner Anchors (Ojales de fijación) */}
                  <div className="absolute top-1.5 left-2.5 w-3 h-3 rounded-full bg-black border border-white/80 flex items-center justify-center shadow-xs">
                    <div className="w-1 h-1 rounded-full bg-zinc-300" />
                  </div>
                  <div className="absolute top-1.5 right-2.5 w-3 h-3 rounded-full bg-black border border-white/80 flex items-center justify-center shadow-xs">
                    <div className="w-1 h-1 rounded-full bg-zinc-300" />
                  </div>

                  {/* Logo Oficial Blanco con sus líneas institucionales */}
                  <img
                    src={getAssetUrl('/logo-white.png')}
                    alt="María Eugenia Fernández"
                    className="h-6 sm:h-7 w-auto object-contain drop-shadow-xs"
                  />
                </div>

                {/* Banda Plena Inferior: Amarilla con letra negra para RESERVADA, Negra con letra blanca para VENDIDA / otras */}
                <div
                  className={`w-full py-1.5 sm:py-2 px-3 flex items-center justify-center border-t-2 border-white shadow-inner ${
                    isReserved ? 'bg-yellow-400' : 'bg-black'
                  }`}
                >
                  <div className="flex items-center justify-center gap-2">
                    <span className={`w-1.5 h-1.5 rounded-full ${isReserved ? 'bg-black' : 'bg-[#48A82D]'}`} />
                    <span
                      className={`text-base sm:text-lg font-black tracking-[0.2em] uppercase font-cinzel leading-none drop-shadow-xs ${
                        isReserved ? 'text-black' : 'text-white'
                      }`}
                    >
                      {property.statusBanner}
                    </span>
                    <span className={`w-1.5 h-1.5 rounded-full ${isReserved ? 'bg-black' : 'bg-[#48A82D]'}`} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Carousel arrows */}
        {property.images.length > 1 && (
          <>
            <button
              onClick={prevImage}
              className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/40 hover:bg-black/70 text-white opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer z-20"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={nextImage}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/40 hover:bg-black/70 text-white opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer z-20"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Image dots */}
            <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1.5">
              {property.images.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === currentImageIndex ? 'w-4 bg-white' : 'w-1.5 bg-white/50'
                  }`}
                />
              ))}
            </div>
          </>
        )}

        {/* Operation & Ref Badge */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 items-center">
          <span className={`text-[10px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wider ${getOperationBadgeColor()}`}>
            {property.operation}
          </span>
          {property.featured && (
            <span className="text-[10px] font-black px-2.5 py-1 rounded-md bg-orange-500 text-black uppercase tracking-wider flex items-center gap-1 shadow-md">
              <Home className="w-3 h-3 text-black shrink-0" />
              <span>DESTACADA</span>
            </span>
          )}
          {isRecentlyUploadedActive(property) && (
            <span className="text-[10px] font-black px-2.5 py-1 rounded-md bg-yellow-400 text-black uppercase tracking-wider flex items-center gap-1 shadow-md">
              <Flame className="w-3 h-3 fill-black text-black shrink-0" />
              <span>RECIÉN SUBIDA</span>
            </span>
          )}
          {(property.videoUrl || property.instagramUrl) && (
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-[linear-gradient(45deg,#f09433_0%,#e6683c_25%,#dc2743_50%,#cc2366_75%,#bc1888_100%)] text-white uppercase tracking-wider flex items-center gap-1 shadow-sm">
              <Instagram className="w-3.5 h-3.5 text-white shrink-0" />
              <span>VIDEO IG</span>
            </span>
          )}
        </div>

        {/* Favorite Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(property.id);
          }}
          className="absolute top-3 right-3 p-2 rounded-full bg-white/80 hover:bg-white text-zinc-800 shadow-md transition-all cursor-pointer"
          title="Guardar en favoritos"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              isFavorite ? 'fill-[#48A82D] text-[#48A82D]' : 'text-zinc-600 hover:text-[#48A82D]'
            }`}
          />
        </button>
      </div>

      {/* CARD BODY DETAILS */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div>
          {/* Price Header */}
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-xl font-black text-zinc-900 tracking-tight">
              {displayPrice()}
            </span>
            {Boolean(property.expensesARS && property.expensesARS > 0) && (
              <span className="text-xs text-zinc-500 font-medium">
                Expensas: ${property.expensesARS?.toLocaleString()}
              </span>
            )}
          </div>

          {/* Title */}
          <h3 
            onClick={() => onSelectProperty(property)}
            className="text-base font-bold text-zinc-900 group-hover:text-[#48A82D] transition-colors line-clamp-1 cursor-pointer"
          >
            {property.title}
          </h3>

          {/* Location */}
          <div className="flex items-center gap-1 text-zinc-500 text-xs mt-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#48A82D] shrink-0" />
            <span className="truncate">{formatLocationName(property.location.zone, property.location.city)}</span>
          </div>
        </div>

        {/* SPECS STRIP */}
        <div className="pt-3 border-t border-zinc-100 grid grid-cols-4 gap-1.5 text-center bg-zinc-50/90 py-3 px-2 rounded-xl">
          {property.operation === 'LOTES' || property.type === 'Lote / Terreno' ? (
            <>
              <div className="col-span-2 flex flex-col items-center justify-center">
                <span className="font-extrabold text-zinc-900 text-sm leading-none">{property.totalArea} m²</span>
                <Maximize className="w-[22px] h-[22px] text-[#48A82D] mt-2" />
              </div>
              <div className="col-span-2 flex flex-col items-center justify-center">
                <span className="font-extrabold text-[#48A82D] text-xs leading-none">
                  {property.lotFeatures?.waterAccess ? 'Agua' : 'Plano'}
                </span>
                <Trees className="w-[22px] h-[22px] text-[#48A82D] mt-2" />
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-col items-center justify-center">
                <span className="font-extrabold text-zinc-900 text-sm sm:text-base leading-none">
                  {property.coveredArea > 0 ? `${property.coveredArea} m²` : '—'}
                </span>
                <Maximize className="w-[22px] h-[22px] text-[#48A82D] mt-2" />
              </div>
              <div className="flex flex-col items-center justify-center">
                <span className="font-extrabold text-zinc-900 text-sm sm:text-base leading-none">
                  {property.bedrooms > 0 ? property.bedrooms : '—'}
                </span>
                <Bed className="w-[22px] h-[22px] text-[#48A82D] mt-2" />
              </div>
              <div className="flex flex-col items-center justify-center">
                <span className="font-extrabold text-zinc-900 text-sm sm:text-base leading-none">
                  {property.bathrooms > 0 ? property.bathrooms : '—'}
                </span>
                <Bath className="w-[22px] h-[22px] text-[#48A82D] mt-2" />
              </div>
              <div className="flex flex-col items-center justify-center">
                <span className="font-extrabold text-zinc-900 text-sm sm:text-base leading-none">
                  {property.garages > 0 ? property.garages : '—'}
                </span>
                <Car className="w-[22px] h-[22px] text-[#48A82D] mt-2" />
              </div>
            </>
          )}
        </div>

        {/* CARD FOOTER ACTIONS */}
        {showConfirmDelete ? (
          <div className="pt-2 flex items-center justify-between gap-2 bg-red-50 p-2.5 rounded-xl border border-red-300 animate-fadeIn">
            <span className="text-[11px] font-bold text-red-900">¿Eliminar esta propiedad?</span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowConfirmDelete(false);
                  if (onDeleteProperty) {
                    onDeleteProperty(property.id);
                  }
                }}
                className="bg-red-600 hover:bg-red-700 text-white px-2.5 py-1.5 rounded-lg text-xs font-black transition-colors cursor-pointer shadow-sm"
              >
                Sí, Eliminar
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowConfirmDelete(false);
                }}
                className="bg-zinc-200 hover:bg-zinc-300 text-zinc-800 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <div className="pt-2 flex items-center gap-1.5">
            {isAdmin && (
              <>
                {onMoveUpProperty && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onMoveUpProperty(property.id);
                    }}
                    className="bg-emerald-100 hover:bg-emerald-200 text-emerald-800 p-2 rounded-lg text-xs font-bold transition-colors cursor-pointer border border-emerald-300"
                    title="Mover propiedad arriba en el catálogo"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                )}
                {onMoveDownProperty && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onMoveDownProperty(property.id);
                    }}
                    className="bg-emerald-100 hover:bg-emerald-200 text-emerald-800 p-2 rounded-lg text-xs font-bold transition-colors cursor-pointer border border-emerald-300"
                    title="Mover propiedad abajo en el catálogo"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onEditProperty) onEditProperty(property);
                  }}
                  className="bg-amber-100 hover:bg-amber-200 text-amber-800 p-2 rounded-lg text-xs font-bold transition-colors cursor-pointer border border-amber-300"
                  title="Editar propiedad en Firebase"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowConfirmDelete(true);
                  }}
                  className="bg-red-100 hover:bg-red-200 text-red-800 p-2 rounded-lg text-xs font-bold transition-colors cursor-pointer border border-red-300"
                  title="Eliminar propiedad"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            <button
              onClick={() => onSelectProperty(property)}
              className="flex-1 bg-zinc-100 hover:bg-[#181818] text-zinc-800 hover:text-white font-bold py-2 px-3 rounded-lg text-xs transition-colors flex items-center justify-center gap-1 cursor-pointer border border-zinc-200"
            >
              <span>Ver Ficha</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>

            <a
              href={`https://wa.me/5492284603168?text=Hola%20MARIA%20EUGENIA%20FERNÁNDEZ%20Inmobiliaria,%20quiero%20consultar%20por%20la%20propiedad%20${encodeURIComponent(property.title)}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackWhatsAppClick('PropertyCard', property.title)}
              className="px-3 py-2 bg-[#48A82D] hover:bg-[#3C8F24] text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer"
              title="Consultar por WhatsApp"
            >
              <span>Consultar</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
};
