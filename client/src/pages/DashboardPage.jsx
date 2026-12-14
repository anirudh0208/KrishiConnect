import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Edit3,
  KeyRound,
  Mic,
  Plus,
  Settings,
  Sprout,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { addDaysIST, getStaleDays, timeAgo, todayIST } from '../utils/dates';
import { formatStallTimings, parseStallTimings } from '../utils/timings';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import {
  CROP_CATEGORIES,
  STATUS_OPTIONS,
  cropLabel,
  formatCurrency,
  getStatusBadgeClasses,
  getStatusDotClasses,
  marketLabel,
} from '../utils/constants';
import { useReferenceData } from '../hooks/useReferenceData';
import CropPicker from '../components/CropPicker';
import NativeSelect from '../components/NativeSelect';
import MarketSelect from '../components/MarketSelect';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import StallTimingsInput from '../components/StallTimingsInput';
import VoiceAddCropModal from '../components/VoiceAddCropModal';
import { EmptyState } from '../components/Feedback';

const EMPTY_CROP_FORM = {
  catalog_key: '',
  crop_name: '',
  category: 'Vegetables',
  price: '',
  unit: 'kg',
  quantity: '',
  status: 'Available',
  harvest_date: todayIST(),
  market_location: '',
  market_is_other: false,
  description: '',
};

function buildDrafts(cropsList) {
  const next = {};
  for (const crop of cropsList) {
    next[crop.id] = {
      price: String(crop.price),
      quantity: String(crop.quantity),
    };
  }
  return next;
}

export default function DashboardPage() {
  const { farmer, updateProfile } = useAuth();
  const { showToast } = useToast();
  const { lang, t, tCategory, tStatus, tUnit } = useLanguage();
  const { crops: catalogCrops, markets } = useReferenceData();
  const formBaseId = useId();
  const cropModalTitleId = `${formBaseId}-crop-modal-title`;

  const [activeTab, setActiveTab] = useState('crops');
  const [crops, setCrops] = useState([]);
  const [staleHideDays, setStaleHideDays] = useState(14);
  const [drafts, setDrafts] = useState({});
  const [inlineErrors, setInlineErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [cropsError, setCropsError] = useState('');
  const [confirmingIds, setConfirmingIds] = useState(() => new Set());
  const [confirmingAll, setConfirmingAll] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [editingCrop, setEditingCrop] = useState(null);
  const [cropForm, setCropForm] = useState(EMPTY_CROP_FORM);
  const [cropFieldErrors, setCropFieldErrors] = useState({});
  const [savingCrop, setSavingCrop] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingCrop, setDeletingCrop] = useState(false);

  const [outlierPrompt, setOutlierPrompt] = useState(null);

  const initialTimings = parseStallTimings(farmer?.stall_timings);
  const [profileForm, setProfileForm] = useState({
    full_name: farmer?.full_name || '',
    phone: farmer?.phone || '',
    market_location: farmer?.market_location || '',
    market_is_other: false,
    stall_from: initialTimings.from,
    stall_to: initialTimings.to,
  });
  const [profileFieldErrors, setProfileFieldErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [passwordFieldErrors, setPasswordFieldErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (farmer) {
      const isKnown = markets.some((m) => m.name_en === farmer.market_location);
      const parsedTimings = parseStallTimings(farmer.stall_timings);
      setProfileForm({
        full_name: farmer.full_name,
        phone: farmer.phone,
        market_location: farmer.market_location,
        market_is_other: Boolean(farmer.market_location) && markets.length > 0 && !isKnown,
        stall_from: parsedTimings.from,
        stall_to: parsedTimings.to,
      });
    }
  }, [farmer, markets]);

  const fetchMyCrops = async () => {
    setLoading(true);
    setCropsError('');
    try {
      const data = await apiRequest('/my-crops');
      const list = data.crops || [];
      setCrops(list);
      setDrafts(buildDrafts(list));
      if (Number.isFinite(Number(data.staleHideDays))) {
        setStaleHideDays(Number(data.staleHideDays));
      }
    } catch (err) {
      const msg = err.message || t('myCropsLoadError');
      setCropsError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyCrops();
  }, []);

  const openAddModal = () => {
    setEditingCrop(null);
    setOutlierPrompt(null);
    setCropFieldErrors({});
    const defaultMarket = farmer?.market_location || '';
    const isKnownMarket = markets.some((m) => m.name_en === defaultMarket);
    setCropForm({
      ...EMPTY_CROP_FORM,
      market_location: defaultMarket,
      market_is_other: Boolean(defaultMarket) && markets.length > 0 && !isKnownMarket,
      harvest_date: todayIST(),
    });
    setModalOpen(true);
  };

  const openEditModal = (crop) => {
    setEditingCrop(crop);
    setOutlierPrompt(null);
    setCropFieldErrors({});
    const isKnownMarket = markets.some((m) => m.name_en === crop.market_location);
    setCropForm({
      catalog_key: crop.catalog_key || '__other__',
      crop_name: crop.crop_name,
      category: crop.category,
      price: String(crop.price),
      unit: crop.unit,
      quantity: String(crop.quantity),
      status: crop.status,
      harvest_date: crop.harvest_date,
      market_location: crop.market_location,
      market_is_other: Boolean(crop.market_location) && markets.length > 0 && !isKnownMarket,
      description: crop.description || '',
    });
    setModalOpen(true);
  };

  const updateDraftField = (cropId, field, value) => {
    setDrafts((prev) => ({
      ...prev,
      [cropId]: {
        ...(prev[cropId] || {}),
        [field]: value,
      },
    }));
    setInlineErrors((prev) => {
      if (!prev[cropId]?.[field]) return prev;
      return {
        ...prev,
        [cropId]: {
          ...prev[cropId],
          [field]: '',
        },
      };
    });
  };

  // Automatic Zero-Stock Status Sync in form UI
  const handleQuantityChange = (nextQuantity) => {
    if (cropFieldErrors.quantity) {
      setCropFieldErrors((prev) => ({ ...prev, quantity: '' }));
    }
    setCropForm((prev) => {
      if (nextQuantity === '') {
        return { ...prev, quantity: nextQuantity };
      }
      const num = Number(nextQuantity);
      if (Number.isFinite(num) && num <= 0) {
        return { ...prev, quantity: nextQuantity, status: 'Sold Out' };
      }
      if (Number.isFinite(num) && num > 0 && prev.status === 'Sold Out') {
        return { ...prev, quantity: nextQuantity, status: 'Available' };
      }
      return { ...prev, quantity: nextQuantity };
    });
  };

  const submitModalCrop = async (confirmPrice = false) => {
    const isOtherCrop = cropForm.catalog_key === '__other__';
    const nextErrors = {};

    if (!cropForm.catalog_key) {
      nextErrors.catalog_key = t('validationSelectCrop');
    }
    if (isOtherCrop && !cropForm.crop_name.trim()) {
      nextErrors.crop_name = t('validationCustomCropName');
    }

    const priceNum = Number(cropForm.price);
    if (cropForm.price === '' || !Number.isFinite(priceNum) || priceNum < 0.01 || priceNum > 1000000) {
      nextErrors.price = t('validationPriceRange');
    }

    const qtyNum = Number(cropForm.quantity);
    if (cropForm.quantity === '' || !Number.isFinite(qtyNum) || qtyNum < 0 || qtyNum > 1000000) {
      nextErrors.quantity = t('validationQuantityRange');
    }

    const currentToday = todayIST();
    const currentMinDate = addDaysIST(currentToday, -365);
    if (
      !cropForm.harvest_date ||
      cropForm.harvest_date < currentMinDate ||
      cropForm.harvest_date > currentToday
    ) {
      nextErrors.harvest_date = t('validationHarvestDate');
    }

    if (!cropForm.market_location.trim()) {
      nextErrors.market_location = t('validationSelectMarket');
    }

    if (cropForm.description.length > 300) {
      nextErrors.description = t('validationDescriptionLength');
    }

    if (Object.keys(nextErrors).length > 0) {
      setCropFieldErrors(nextErrors);
      return;
    }

    setCropFieldErrors({});
    setSavingCrop(true);
    try {
      const syncedStatus = qtyNum <= 0 ? 'Sold Out' : cropForm.status;

      const payload = {
        catalog_key: isOtherCrop ? null : cropForm.catalog_key,
        crop_name: cropForm.crop_name.trim(),
        category: cropForm.category,
        price: priceNum,
        unit: cropForm.unit,
        quantity: qtyNum,
        status: syncedStatus,
        harvest_date: cropForm.harvest_date,
        market_location: cropForm.market_location.trim(),
        market_is_other: cropForm.market_is_other,
        description: cropForm.description,
        ...(confirmPrice ? { confirm_price: true } : {}),
      };

      if (editingCrop) {
        const data = await apiRequest(`/crops/${editingCrop.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setCrops((prev) => prev.map((c) => (c.id === editingCrop.id ? data.crop : c)));
        setDrafts((prev) => ({
          ...prev,
          [editingCrop.id]: {
            price: String(data.crop.price),
            quantity: String(data.crop.quantity),
          },
        }));
        showToast(t('cropUpdatedToast', { crop: cropLabel(data.crop, lang) }));
      } else {
        const data = await apiRequest('/crops', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setCrops((prev) => [data.crop, ...prev]);
        setDrafts((prev) => ({
          ...prev,
          [data.crop.id]: {
            price: String(data.crop.price),
            quantity: String(data.crop.quantity),
          },
        }));
        showToast(t('cropAddedToast', { crop: cropLabel(data.crop, lang) }));
      }
      setOutlierPrompt(null);
      setModalOpen(false);
    } catch (err) {
      if (err.code === 'PRICE_OUTLIER') {
        setOutlierPrompt({
          scope: 'modal',
          median: err.median,
          unit: cropForm.unit,
        });
      } else {
        showToast(err.message || t('cropSaveFailed'), 'error');
      }
    } finally {
      setSavingCrop(false);
    }
  };

  const handleSaveCrop = async (e) => {
    e.preventDefault();
    await submitModalCrop(false);
  };

  const executeQuickUpdate = async (crop, payload, { confirmPrice = false } = {}) => {
    const prevCrops = crops;
    const prevDrafts = drafts;

    const nextPrice = payload.price !== undefined ? Number(payload.price) : crop.price;
    let nextQty = payload.quantity !== undefined ? Number(payload.quantity) : crop.quantity;
    let nextStatus = crop.status;

    if (payload.sold_out === true) {
      nextQty = 0;
      nextStatus = 'Sold Out';
    } else if (payload.sold_out === false) {
      nextQty = payload.quantity !== undefined ? Number(payload.quantity) : crop.quantity > 0 ? crop.quantity : 1;
      nextStatus = nextQty <= 0 ? 'Sold Out' : 'Available';
    } else if (nextQty <= 0) {
      nextQty = 0;
      nextStatus = 'Sold Out';
    } else if (crop.status === 'Sold Out' && nextQty > 0) {
      nextStatus = 'Available';
    }

    const optimisticCrop = {
      ...crop,
      price: nextPrice,
      quantity: nextQty,
      status: nextStatus,
      updated_at: new Date().toISOString(),
    };

    setCrops((curr) => curr.map((c) => (c.id === crop.id ? optimisticCrop : c)));
    setDrafts((curr) => ({
      ...curr,
      [crop.id]: {
        price: String(nextPrice),
        quantity: String(nextQty),
      },
    }));

    try {
      const data = await apiRequest(`/crops/${crop.id}/quick`, {
        method: 'PATCH',
        body: JSON.stringify({
          ...payload,
          ...(confirmPrice ? { confirm_price: true } : {}),
        }),
      });
      setCrops((curr) => curr.map((c) => (c.id === crop.id ? data.crop : c)));
      setDrafts((curr) => ({
        ...curr,
        [crop.id]: {
          price: String(data.crop.price),
          quantity: String(data.crop.quantity),
        },
      }));
      setOutlierPrompt(null);
      showToast(t('quickUpdateSuccess'));
    } catch (err) {
      setCrops(prevCrops);
      setDrafts(prevDrafts);
      if (err.code === 'PRICE_OUTLIER') {
        setOutlierPrompt({
          scope: 'quick',
          crop,
          payload,
          median: err.median,
          unit: crop.unit,
        });
      } else {
        showToast(err.message || t('quickUpdateFailed'), 'error');
      }
    }
  };

  const handleInlineUpdate = (crop) => {
    const draft = drafts[crop.id] || { price: String(crop.price), quantity: String(crop.quantity) };
    const priceNum = Number(draft.price);
    const qtyNum = Number(draft.quantity);
    const nextRowErrors = {};
    if (draft.price === '' || !Number.isFinite(priceNum) || priceNum < 0.01 || priceNum > 1000000) {
      nextRowErrors.price = t('validationInlinePrice');
    }
    if (draft.quantity === '' || !Number.isFinite(qtyNum) || qtyNum < 0 || qtyNum > 1000000) {
      nextRowErrors.quantity = t('validationInlineQty');
    }
    if (Object.keys(nextRowErrors).length > 0) {
      setInlineErrors((prev) => ({ ...prev, [crop.id]: nextRowErrors }));
      return;
    }
    setInlineErrors((prev) => {
      if (!prev[crop.id]) return prev;
      const copy = { ...prev };
      delete copy[crop.id];
      return copy;
    });
    executeQuickUpdate(crop, { price: priceNum, quantity: qtyNum });
  };

  const handleToggleStock = (crop) => {
    if (crop.status === 'Sold Out') {
      const draftQty = Number(drafts[crop.id]?.quantity);
      const restockQty = Number.isFinite(draftQty) && draftQty > 0 ? draftQty : 1;
      executeQuickUpdate(crop, { sold_out: false, quantity: restockQty });
    } else {
      executeQuickUpdate(crop, { sold_out: true });
    }
  };

  const handleDeleteCrop = (crop) => {
    setDeleteTarget(crop);
  };

  const confirmDeleteCrop = async () => {
    if (!deleteTarget) return;
    const label = cropLabel(deleteTarget, lang);
    setDeletingCrop(true);
    try {
      await apiRequest(`/crops/${deleteTarget.id}`, { method: 'DELETE' });
      setCrops((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast(t('cropDeletedToast', { crop: label }));
    } catch (err) {
      showToast(err.message || t('cropDeleteFailed'), 'error');
    } finally {
      setDeletingCrop(false);
    }
  };

  const getCropAgeDays = (crop) => {
    if (!crop?.updated_at) return 0;
    const parsed = Date.parse(crop.updated_at);
    if (Number.isNaN(parsed)) return 0;
    return Math.max(0, (Date.now() - parsed) / 86400000);
  };

  const isCropHidden = (crop) => getCropAgeDays(crop) > staleHideDays;
  const isCropStaleOrHidden = (crop) => getCropAgeDays(crop) > 3 || isCropHidden(crop);

  const handleConfirmCrop = async (crop) => {
    setConfirmingIds((prev) => {
      const next = new Set(prev);
      next.add(crop.id);
      return next;
    });
    try {
      const data = await apiRequest(`/crops/${crop.id}/confirm`, { method: 'POST' });
      setCrops((prev) => prev.map((c) => (c.id === crop.id ? data.crop : c)));
      showToast(t('confirmSuccess'));
    } catch (err) {
      showToast(err.message || t('confirmFailed'), 'error');
    } finally {
      setConfirmingIds((prev) => {
        const next = new Set(prev);
        next.delete(crop.id);
        return next;
      });
    }
  };

  const handleConfirmAll = async () => {
    const targets = crops.filter(isCropStaleOrHidden);
    if (targets.length === 0) return;
    setConfirmingAll(true);
    try {
      const results = await Promise.allSettled(
        targets.map((crop) => apiRequest(`/crops/${crop.id}/confirm`, { method: 'POST' }))
      );
      const updatedById = new Map();
      let failedCount = 0;
      for (const res of results) {
        if (res.status === 'fulfilled' && res.value?.crop) {
          updatedById.set(res.value.crop.id, res.value.crop);
        } else {
          failedCount += 1;
        }
      }
      if (updatedById.size > 0) {
        setCrops((prev) => prev.map((c) => updatedById.get(c.id) || c));
      }
      if (failedCount === 0) {
        showToast(t('confirmAllSuccess', { count: updatedById.size }));
      } else {
        showToast(t('confirmFailed'), 'error');
      }
    } finally {
      setConfirmingAll(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!profileForm.full_name.trim()) {
      nextErrors.full_name = t('validationFullNameRequired');
    }
    let cleanedPhone = profileForm.phone.replace(/[\s-]/g, '');
    if (cleanedPhone.startsWith('+91')) cleanedPhone = cleanedPhone.slice(3);
    else if (cleanedPhone.startsWith('91') && cleanedPhone.length === 12) cleanedPhone = cleanedPhone.slice(2);
    else if (cleanedPhone.startsWith('0') && cleanedPhone.length === 11) cleanedPhone = cleanedPhone.slice(1);
    if (!/^\d{10}$/.test(cleanedPhone)) {
      nextErrors.phone = t('invalidPhoneDetailedError');
    }
    if (!profileForm.market_location.trim()) {
      nextErrors.market_location = t('validationSelectMarket');
    }
    if (!profileForm.stall_from || !profileForm.stall_to) {
      nextErrors.stall_timings = t('validationStallTimingsRequired');
    } else if (profileForm.stall_from >= profileForm.stall_to) {
      nextErrors.stall_timings = t('validationStallTimingsOrder');
    }

    if (Object.keys(nextErrors).length > 0) {
      setProfileFieldErrors(nextErrors);
      return;
    }

    setProfileFieldErrors({});
    setSavingProfile(true);
    try {
      await updateProfile({
        full_name: profileForm.full_name.trim(),
        phone: cleanedPhone,
        market_location: profileForm.market_location.trim(),
        stall_timings: formatStallTimings(profileForm.stall_from, profileForm.stall_to),
      });
      showToast(t('profileUpdatedToast'));
    } catch (err) {
      showToast(err.message || t('profileUpdateFailed'), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!passwordForm.current_password) {
      nextErrors.current_password = t('validationCurrentPasswordRequired');
    }
    if (passwordForm.new_password.length < 8) {
      nextErrors.new_password = t('passwordMinLengthError');
    }
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      nextErrors.confirm_password = t('passwordMismatchError');
    }
    if (Object.keys(nextErrors).length > 0) {
      setPasswordFieldErrors(nextErrors);
      return;
    }

    setPasswordFieldErrors({});
    setSavingPassword(true);
    try {
      await apiRequest('/auth/password', {
        method: 'PUT',
        body: JSON.stringify({
          current_password: passwordForm.current_password,
          new_password: passwordForm.new_password,
        }),
      });
      setPasswordForm({ current_password: '', new_password: '', confirm_password: '' });
      showToast(t('passwordUpdatedSuccess'));
    } catch (err) {
      const msg = err.message || t('passwordUpdateFailed');
      if (err.code === 'WRONG_PASSWORD') {
        setPasswordFieldErrors({ current_password: msg });
      } else {
        showToast(msg, 'error');
      }
    } finally {
      setSavingPassword(false);
    }
  };

  const today = todayIST();
  const minHarvestDate = addDaysIST(today, -365);
  const staleOrHiddenCrops = crops.filter(isCropStaleOrHidden);
  const hiddenCount = crops.filter(isCropHidden).length;

  const renderFreshness = (crop) => {
    const staleDays = getStaleDays(crop.updated_at);
    const hidden = isCropHidden(crop);
    const freshnessText = timeAgo(crop.updated_at, lang);
    if (hidden || staleDays > 3) {
      return (
        <div className="flex flex-wrap items-center gap-1.5">
          {hidden && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-red-500/12 text-red-800 border border-red-500/25">
              <span>{t('hiddenFromBuyersBadge')}</span>
            </span>
          )}
          {staleDays > 3 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/12 text-amber-800 border border-amber-500/25">
              <Clock className="w-3 h-3 shrink-0" />
              <span>{t('notUpdatedForDays', { days: staleDays })}</span>
            </span>
          )}
        </div>
      );
    }
    if (!freshnessText) return null;
    return (
      <span className="inline-flex items-center gap-1 text-[11px] text-[#4B5563]">
        <Clock className="w-3 h-3 shrink-0" />
        <span>{freshnessText}</span>
      </span>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header Banner */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#111827] tracking-tight">
            {t('welcomePrefix')} {farmer?.full_name}
          </h1>
          <p className="text-sm text-[#4B5563] mt-1">
            {marketLabel(farmer?.market_location, lang, markets)} • {t('stallTimings')}: {farmer?.stall_timings}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to={
              crops.length > 0
                ? `/trends?crop=${encodeURIComponent(
                    crops[0].catalog_key ||
                      crops[0].crop_name.trim().replace(/\s+/g, ' ').toLowerCase()
                  )}`
                : '/trends'
            }
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium bg-emerald-500/12 text-[#14532D] border border-emerald-600/20 hover:bg-emerald-500/20 transition-all active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none"
          >
            <TrendingUp className="w-4 h-4" />
            <span>{t('seePriceTrendsBtn')}</span>
          </Link>
          <button
            type="button"
            onClick={() => setVoiceModalOpen(true)}
            className="min-h-[52px] inline-flex items-center gap-2.5 px-6 py-3 rounded-full text-sm sm:text-base font-semibold bg-gradient-to-b from-emerald-600 to-emerald-800 hover:from-emerald-700 hover:to-emerald-900 text-white shadow-md shadow-emerald-900/15 transition-all active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
          >
            <Mic className="w-5 h-5" />
            <span>{t('speakToAddCropBtn')}</span>
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="min-h-[48px] inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium glass-btn-primary transition-all active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('addNewCropBtn')}</span>
          </button>
        </div>
      </div>

      {/* iOS-Style Segmented Tabs */}
      <div className="inline-flex items-center gap-1 glass-recessed rounded-full p-1">
        <button
          type="button"
          onClick={() => setActiveTab('crops')}
          className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium transition-all focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer ${
            activeTab === 'crops'
              ? 'bg-white/95 text-[#14532D] shadow-[0_2px_10px_rgba(15,23,42,0.08)] border border-slate-200/70'
              : 'text-[#4B5563] hover:text-[#111827] border border-transparent'
          }`}
        >
          <Sprout className="w-4 h-4" />
          <span>{t('myCropListings')}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium transition-all focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer ${
            activeTab === 'profile'
              ? 'bg-white/95 text-[#14532D] shadow-[0_2px_10px_rgba(15,23,42,0.08)] border border-slate-200/70'
              : 'text-[#4B5563] hover:text-[#111827] border border-transparent'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>{t('profileSettings')}</span>
        </button>
      </div>

      {/* Inline Outlier Confirmation Panel */}
      {outlierPrompt?.scope === 'quick' && (
        <div
          role="alert"
          className="glass-card rounded-2xl p-4 border border-amber-500/30 bg-amber-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 text-sm text-amber-900">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <span>
              {t('priceOutlierPrompt', {
                price: formatCurrency(outlierPrompt.median),
                unit: tUnit(outlierPrompt.unit),
              })}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setOutlierPrompt(null)}
              className="min-h-[44px] px-4 py-2 rounded-full text-xs font-medium glass-btn-secondary cursor-pointer"
            >
              {t('cancelBtn')}
            </button>
            <button
              type="button"
              onClick={() =>
                executeQuickUpdate(outlierPrompt.crop, outlierPrompt.payload, { confirmPrice: true })
              }
              className="min-h-[44px] px-4 py-2 rounded-full text-xs font-medium glass-btn-primary cursor-pointer"
            >
              {t('confirmPriceBtn')}
            </button>
          </div>
        </div>
      )}

      {/* Tab Content */}
      {activeTab === 'crops' ? (
        loading ? (
          <div className="glass-card rounded-3xl p-6 space-y-3 animate-pulse">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 bg-black/[0.05] rounded-2xl" />
            ))}
          </div>
        ) : cropsError ? (
          <EmptyState
            icon={Sprout}
            title={t('loadErrorTitle')}
            description={cropsError}
            action={
              <button
                type="button"
                onClick={fetchMyCrops}
                className="min-h-[44px] px-5 py-2.5 rounded-full text-sm font-medium glass-btn-primary active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
              >
                {t('tryAgain')}
              </button>
            }
          />
        ) : crops.length === 0 ? (
          <EmptyState
            icon={Sprout}
            title={t('noFarmerCropsTitle')}
            description={t('noFarmerCropsDesc')}
            action={
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setVoiceModalOpen(true)}
                  className="min-h-[52px] inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm sm:text-base font-semibold bg-gradient-to-b from-emerald-600 to-emerald-800 hover:from-emerald-700 hover:to-emerald-900 text-white shadow-md shadow-emerald-900/15 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
                >
                  <Mic className="w-5 h-5" />
                  <span>{t('speakToAddCropBtn')}</span>
                </button>
                <button
                  type="button"
                  onClick={openAddModal}
                  className="min-h-[48px] inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium glass-btn-primary active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t('addNewCropBtn')}</span>
                </button>
              </div>
            }
          />
        ) : (
          <>
            {staleOrHiddenCrops.length > 0 && (
              <div
                role="status"
                className="glass-card rounded-2xl p-4 border border-amber-500/30 bg-amber-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 text-sm text-amber-950">
                  <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">{t('staleBannerTitle')}</p>
                    <p className="text-xs sm:text-sm text-amber-900/90 mt-0.5">
                      {t('staleBannerDesc', { count: staleOrHiddenCrops.length })}
                      {hiddenCount > 0 && (
                        <>
                          {' '}
                          {t('staleBannerHiddenNote', {
                            hidden: hiddenCount,
                            days: staleHideDays,
                          })}
                        </>
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={confirmingAll}
                  onClick={handleConfirmAll}
                  className="shrink-0 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium glass-btn-primary disabled:opacity-60 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{confirmingAll ? t('confirmingBtn') : t('confirmAllBtn')}</span>
                </button>
              </div>
            )}

            {/* Mobile Card Layout */}
            <div className="md:hidden space-y-3">
              {crops.map((crop) => {
                const draft = drafts[crop.id] || {
                  price: String(crop.price),
                  quantity: String(crop.quantity),
                };
                const rowErr = inlineErrors[crop.id] || {};
                const mobPriceId = `${formBaseId}-mob-price-${crop.id}`;
                const mobPriceErrId = `${formBaseId}-mob-price-err-${crop.id}`;
                const mobQtyId = `${formBaseId}-mob-qty-${crop.id}`;
                const mobQtyErrId = `${formBaseId}-mob-qty-err-${crop.id}`;
                const isSoldOut = crop.status === 'Sold Out';

                return (
                  <div key={crop.id} className="glass-card rounded-2xl p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-[#111827] tracking-tight">
                          {cropLabel(crop, lang)}
                        </div>
                        <div className="text-xs text-[#4B5563]">
                          {tCategory(crop.category)} • {marketLabel(crop.market_location, lang, markets)}
                        </div>
                        <div className="mt-1">{renderFreshness(crop)}</div>
                      </div>
                      <span
                        className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${getStatusBadgeClasses(
                          crop.status
                        )}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${getStatusDotClasses(crop.status)}`} />
                        <span>{tStatus(crop.status)}</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 border-y border-slate-200/70 py-2.5">
                      <div>
                        <label htmlFor={mobPriceId} className="block text-[11px] font-medium text-[#4B5563] mb-1">
                          {t('priceLabel')} (₹ / {tUnit(crop.unit)})
                        </label>
                        <input
                          id={mobPriceId}
                          type="number"
                          inputMode="decimal"
                          step="0.01"
                          min="0.01"
                          max="1000000"
                          value={draft.price}
                          aria-describedby={rowErr.price ? mobPriceErrId : undefined}
                          aria-invalid={Boolean(rowErr.price)}
                          onChange={(e) => updateDraftField(crop.id, 'price', e.target.value)}
                          className={`w-full min-h-[44px] px-3 py-1.5 rounded-xl glass-recessed text-base sm:text-sm font-semibold text-[#14532D] tabular-nums focus:bg-white/85 focus:outline-none focus:ring-2 ${
                            rowErr.price ? 'border-red-400 focus:ring-red-500/25' : 'focus:ring-emerald-500/30'
                          }`}
                        />
                        {rowErr.price && (
                          <p id={mobPriceErrId} className="mt-1 text-[11px] font-medium text-red-700">
                            {rowErr.price}
                          </p>
                        )}
                      </div>
                      <div>
                        <label htmlFor={mobQtyId} className="block text-[11px] font-medium text-[#4B5563] mb-1">
                          {t('qtyLabel')} ({tUnit(crop.unit)})
                        </label>
                        <input
                          id={mobQtyId}
                          type="number"
                          inputMode="decimal"
                          step="0.1"
                          min="0"
                          max="1000000"
                          value={draft.quantity}
                          aria-describedby={rowErr.quantity ? mobQtyErrId : undefined}
                          aria-invalid={Boolean(rowErr.quantity)}
                          onChange={(e) => updateDraftField(crop.id, 'quantity', e.target.value)}
                          className={`w-full min-h-[44px] px-3 py-1.5 rounded-xl glass-recessed text-base sm:text-sm text-[#111827] tabular-nums focus:bg-white/85 focus:outline-none focus:ring-2 ${
                            rowErr.quantity ? 'border-red-400 focus:ring-red-500/25' : 'focus:ring-emerald-500/30'
                          }`}
                        />
                        {rowErr.quantity && (
                          <p id={mobQtyErrId} className="mt-1 text-[11px] font-medium text-red-700">
                            {rowErr.quantity}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleInlineUpdate(crop)}
                        className="min-h-[44px] inline-flex items-center justify-center px-3 py-2 rounded-2xl text-xs font-medium glass-btn-primary active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
                      >
                        {t('updateBtn')}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleStock(crop)}
                        className="min-h-[44px] inline-flex items-center justify-center px-3 py-2 rounded-2xl text-xs font-medium glass-btn-secondary active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
                      >
                        {isSoldOut ? t('backInStockBtn') : t('markSoldOutBtn')}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(crop)}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-medium glass-btn-secondary active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{t('editBtn')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCrop(crop)}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-medium border border-red-500/25 bg-red-500/10 text-red-700 hover:bg-red-500/15 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-red-500/30 focus:outline-none cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t('deleteBtn')}</span>
                      </button>
                    </div>

                    {isCropStaleOrHidden(crop) && (
                      <button
                        type="button"
                        disabled={confirmingAll || confirmingIds.has(crop.id)}
                        onClick={() => handleConfirmCrop(crop)}
                        className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-medium bg-amber-500/15 hover:bg-amber-500/25 text-amber-950 border border-amber-500/30 disabled:opacity-60 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-amber-500/30 focus:outline-none cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          {confirmingIds.has(crop.id)
                            ? t('confirmingBtn')
                            : t('confirmStillAvailableBtn')}
                        </span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop Table Layout */}
            <div className="hidden md:block glass-card rounded-3xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="sticky top-0 bg-white/75 backdrop-blur-md border-b border-slate-200/70 text-xs font-semibold text-[#4B5563] uppercase tracking-wider">
                      <th className="py-4 px-5">{t('colCrop')}</th>
                      <th className="py-4 px-5">{t('colPrice')}</th>
                      <th className="py-4 px-5">{t('colQty')}</th>
                      <th className="py-4 px-5">{t('colStatus')}</th>
                      <th className="py-4 px-5 text-right">{t('colAction')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60 text-sm">
                    {crops.map((crop) => {
                      const draft = drafts[crop.id] || {
                        price: String(crop.price),
                        quantity: String(crop.quantity),
                      };
                      const rowErr = inlineErrors[crop.id] || {};
                      const deskPriceErrId = `${formBaseId}-desk-price-err-${crop.id}`;
                      const deskQtyErrId = `${formBaseId}-desk-qty-err-${crop.id}`;
                      const isSoldOut = crop.status === 'Sold Out';

                      return (
                        <tr key={crop.id} className="hover:bg-white/50 transition-colors">
                          <td className="py-4 px-5">
                            <div className="font-semibold text-[#111827]">{cropLabel(crop, lang)}</div>
                            <div className="text-xs text-[#4B5563]">
                              {tCategory(crop.category)} • {marketLabel(crop.market_location, lang, markets)}
                            </div>
                            <div className="mt-1">{renderFreshness(crop)}</div>
                          </td>
                          <td className="py-4 px-5 align-top">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                inputMode="decimal"
                                step="0.01"
                                min="0.01"
                                max="1000000"
                                aria-label={`${t('priceLabel')} ${cropLabel(crop, lang)}`}
                                aria-describedby={rowErr.price ? deskPriceErrId : undefined}
                                aria-invalid={Boolean(rowErr.price)}
                                value={draft.price}
                                onChange={(e) => updateDraftField(crop.id, 'price', e.target.value)}
                                className={`w-24 min-h-[44px] px-2.5 py-1 rounded-xl glass-recessed text-sm font-bold text-[#14532D] tabular-nums focus:bg-white/85 focus:outline-none focus:ring-2 ${
                                  rowErr.price ? 'border-red-400 focus:ring-red-500/25' : 'focus:ring-emerald-500/30'
                                }`}
                              />
                              <span className="text-xs text-[#4B5563]">/ {tUnit(crop.unit)}</span>
                            </div>
                            {rowErr.price && (
                              <p id={deskPriceErrId} className="mt-1 text-[11px] font-medium text-red-700">
                                {rowErr.price}
                              </p>
                            )}
                          </td>
                          <td className="py-4 px-5 align-top">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                inputMode="decimal"
                                step="0.1"
                                min="0"
                                max="1000000"
                                aria-label={`${t('qtyLabel')} ${cropLabel(crop, lang)}`}
                                aria-describedby={rowErr.quantity ? deskQtyErrId : undefined}
                                aria-invalid={Boolean(rowErr.quantity)}
                                value={draft.quantity}
                                onChange={(e) => updateDraftField(crop.id, 'quantity', e.target.value)}
                                className={`w-20 min-h-[44px] px-2.5 py-1 rounded-xl glass-recessed text-sm text-[#111827] tabular-nums focus:bg-white/85 focus:outline-none focus:ring-2 ${
                                  rowErr.quantity ? 'border-red-400 focus:ring-red-500/25' : 'focus:ring-emerald-500/30'
                                }`}
                              />
                              <span className="text-xs text-[#4B5563]">{tUnit(crop.unit)}</span>
                            </div>
                            {rowErr.quantity && (
                              <p id={deskQtyErrId} className="mt-1 text-[11px] font-medium text-red-700">
                                {rowErr.quantity}
                              </p>
                            )}
                          </td>
                          <td className="py-4 px-5">
                            <span
                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${getStatusBadgeClasses(
                                crop.status
                              )}`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${getStatusDotClasses(crop.status)}`}
                              />
                              <span>{tStatus(crop.status)}</span>
                            </span>
                          </td>
                          <td className="py-4 px-5 text-right">
                            <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                              {isCropStaleOrHidden(crop) && (
                                <button
                                  type="button"
                                  disabled={confirmingAll || confirmingIds.has(crop.id)}
                                  onClick={() => handleConfirmCrop(crop)}
                                  className="min-h-[44px] inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium bg-amber-500/15 hover:bg-amber-500/25 text-amber-950 border border-amber-500/30 disabled:opacity-60 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-amber-500/30 focus:outline-none cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>
                                    {confirmingIds.has(crop.id)
                                      ? t('confirmingBtn')
                                      : t('confirmStillAvailableBtn')}
                                  </span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleInlineUpdate(crop)}
                                className="min-h-[44px] inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-medium glass-btn-primary active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
                              >
                                {t('updateBtn')}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleStock(crop)}
                                className="min-h-[44px] inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-medium glass-btn-secondary active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
                              >
                                {isSoldOut ? t('backInStockBtn') : t('markSoldOutBtn')}
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(crop)}
                                className="min-h-[44px] inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-medium glass-btn-secondary active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>{t('editBtn')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteCrop(crop)}
                                className="min-h-[44px] inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-medium border border-red-500/25 bg-red-500/10 text-red-700 hover:bg-red-500/15 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-red-500/30 focus:outline-none cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>{t('deleteBtn')}</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )
      ) : (
        <div className="glass-card rounded-3xl p-6 sm:p-8 max-w-xl">
          <h2 className="text-lg font-semibold text-[#111827] tracking-tight mb-1">
            {t('profileSettings')}
          </h2>
          <p className="text-sm text-[#4B5563] mb-6">{t('profileSettingsSubtitle')}</p>
          <form onSubmit={handleSaveProfile} noValidate className="space-y-4">
            <div>
              <label
                htmlFor={`${formBaseId}-profile-name`}
                className="block text-sm font-medium text-[#111827] mb-1.5"
              >
                {t('fullNameLabel')}
              </label>
              <input
                id={`${formBaseId}-profile-name`}
                type="text"
                maxLength={80}
                value={profileForm.full_name}
                aria-describedby={profileFieldErrors.full_name ? `${formBaseId}-profile-name-err` : undefined}
                aria-invalid={Boolean(profileFieldErrors.full_name)}
                onChange={(e) => {
                  setProfileForm((p) => ({ ...p, full_name: e.target.value }));
                  if (profileFieldErrors.full_name) {
                    setProfileFieldErrors((pe) => ({ ...pe, full_name: '' }));
                  }
                }}
                className={`w-full min-h-[44px] px-4 py-2.5 rounded-2xl glass-recessed text-base sm:text-sm text-[#111827] focus:bg-white/85 focus:outline-none focus:ring-2 transition-all ${
                  profileFieldErrors.full_name
                    ? 'border-red-400 focus:ring-red-500/25'
                    : 'focus:ring-emerald-500/30'
                }`}
                required
              />
              {profileFieldErrors.full_name && (
                <p id={`${formBaseId}-profile-name-err`} className="mt-1.5 text-xs font-medium text-red-700">
                  {profileFieldErrors.full_name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${formBaseId}-profile-phone`}
                className="block text-sm font-medium text-[#111827] mb-1.5"
              >
                {t('phoneNumberLabel')}
              </label>
              <input
                id={`${formBaseId}-profile-phone`}
                type="tel"
                inputMode="tel"
                value={profileForm.phone}
                aria-describedby={profileFieldErrors.phone ? `${formBaseId}-profile-phone-err` : undefined}
                aria-invalid={Boolean(profileFieldErrors.phone)}
                onChange={(e) => {
                  setProfileForm((p) => ({ ...p, phone: e.target.value }));
                  if (profileFieldErrors.phone) {
                    setProfileFieldErrors((pe) => ({ ...pe, phone: '' }));
                  }
                }}
                className={`w-full min-h-[44px] px-4 py-2.5 rounded-2xl glass-recessed text-base sm:text-sm text-[#111827] focus:bg-white/85 focus:outline-none focus:ring-2 transition-all ${
                  profileFieldErrors.phone
                    ? 'border-red-400 focus:ring-red-500/25'
                    : 'focus:ring-emerald-500/30'
                }`}
                required
              />
              {profileFieldErrors.phone && (
                <p id={`${formBaseId}-profile-phone-err`} className="mt-1.5 text-xs font-medium text-red-700">
                  {profileFieldErrors.phone}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${formBaseId}-profile-market`}
                className="block text-sm font-medium text-[#111827] mb-1.5"
              >
                {t('marketLocationLabel')}
              </label>
              <MarketSelect
                id={`${formBaseId}-profile-market`}
                markets={markets}
                value={profileForm.market_location}
                isOther={profileForm.market_is_other}
                ariaLabel={t('marketLocationLabel')}
                ariaDescribedBy={profileFieldErrors.market_location ? `${formBaseId}-profile-market-err` : undefined}
                ariaInvalid={Boolean(profileFieldErrors.market_location)}
                onChange={({ market_location, market_is_other }) => {
                  setProfileForm((p) => ({ ...p, market_location, market_is_other }));
                  if (profileFieldErrors.market_location) {
                    setProfileFieldErrors((pe) => ({ ...pe, market_location: '' }));
                  }
                }}
              />
              {profileFieldErrors.market_location && (
                <p id={`${formBaseId}-profile-market-err`} className="mt-1.5 text-xs font-medium text-red-700">
                  {profileFieldErrors.market_location}
                </p>
              )}
            </div>

            <StallTimingsInput
              from={profileForm.stall_from}
              to={profileForm.stall_to}
              error={profileFieldErrors.stall_timings}
              errorId={`${formBaseId}-profile-timings-err`}
              onChange={({ from, to }) => {
                setProfileForm((p) => ({ ...p, stall_from: from, stall_to: to }));
                if (profileFieldErrors.stall_timings) {
                  setProfileFieldErrors((pe) => ({ ...pe, stall_timings: '' }));
                }
              }}
            />

            <button
              type="submit"
              disabled={savingProfile}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium glass-btn-primary disabled:opacity-60 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{savingProfile ? t('savingBtn') : t('saveChangesBtn')}</span>
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-200/70">
            <h3 className="text-base font-semibold text-[#111827] tracking-tight mb-1">
              {t('changePasswordTitle')}
            </h3>
            <p className="text-sm text-[#4B5563] mb-4">{t('changePasswordSubtitle')}</p>
            <form onSubmit={handleChangePassword} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor={`${formBaseId}-curr-pwd`}
                  className="block text-sm font-medium text-[#111827] mb-1.5"
                >
                  {t('currentPasswordLabel')}
                </label>
                <input
                  id={`${formBaseId}-curr-pwd`}
                  type="password"
                  value={passwordForm.current_password}
                  aria-describedby={
                    passwordFieldErrors.current_password ? `${formBaseId}-curr-pwd-err` : undefined
                  }
                  aria-invalid={Boolean(passwordFieldErrors.current_password)}
                  onChange={(e) => {
                    setPasswordForm((p) => ({ ...p, current_password: e.target.value }));
                    if (passwordFieldErrors.current_password) {
                      setPasswordFieldErrors((pe) => ({ ...pe, current_password: '' }));
                    }
                  }}
                  placeholder={t('currentPasswordPlaceholder')}
                  className={`w-full min-h-[44px] px-4 py-2.5 rounded-2xl glass-recessed text-base sm:text-sm text-[#111827] placeholder:text-gray-400 focus:bg-white/85 focus:outline-none focus:ring-2 transition-all ${
                    passwordFieldErrors.current_password
                      ? 'border-red-400 focus:ring-red-500/25'
                      : 'focus:ring-emerald-500/30'
                  }`}
                  required
                />
                {passwordFieldErrors.current_password && (
                  <p id={`${formBaseId}-curr-pwd-err`} className="mt-1.5 text-xs font-medium text-red-700">
                    {passwordFieldErrors.current_password}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor={`${formBaseId}-new-pwd`}
                  className="block text-sm font-medium text-[#111827] mb-1.5"
                >
                  {t('newPasswordLabel')}
                </label>
                <input
                  id={`${formBaseId}-new-pwd`}
                  type="password"
                  minLength={8}
                  value={passwordForm.new_password}
                  aria-describedby={
                    passwordFieldErrors.new_password ? `${formBaseId}-new-pwd-err` : undefined
                  }
                  aria-invalid={Boolean(passwordFieldErrors.new_password)}
                  onChange={(e) => {
                    setPasswordForm((p) => ({ ...p, new_password: e.target.value }));
                    if (passwordFieldErrors.new_password) {
                      setPasswordFieldErrors((pe) => ({ ...pe, new_password: '' }));
                    }
                  }}
                  placeholder={t('newPasswordPlaceholder')}
                  className={`w-full min-h-[44px] px-4 py-2.5 rounded-2xl glass-recessed text-base sm:text-sm text-[#111827] placeholder:text-gray-400 focus:bg-white/85 focus:outline-none focus:ring-2 transition-all ${
                    passwordFieldErrors.new_password
                      ? 'border-red-400 focus:ring-red-500/25'
                      : 'focus:ring-emerald-500/30'
                  }`}
                  required
                />
                {passwordFieldErrors.new_password && (
                  <p id={`${formBaseId}-new-pwd-err`} className="mt-1.5 text-xs font-medium text-red-700">
                    {passwordFieldErrors.new_password}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor={`${formBaseId}-confirm-pwd`}
                  className="block text-sm font-medium text-[#111827] mb-1.5"
                >
                  {t('confirmNewPasswordLabel')}
                </label>
                <input
                  id={`${formBaseId}-confirm-pwd`}
                  type="password"
                  minLength={8}
                  value={passwordForm.confirm_password}
                  aria-describedby={
                    passwordFieldErrors.confirm_password ? `${formBaseId}-confirm-pwd-err` : undefined
                  }
                  aria-invalid={Boolean(passwordFieldErrors.confirm_password)}
                  onChange={(e) => {
                    setPasswordForm((p) => ({ ...p, confirm_password: e.target.value }));
                    if (passwordFieldErrors.confirm_password) {
                      setPasswordFieldErrors((pe) => ({ ...pe, confirm_password: '' }));
                    }
                  }}
                  placeholder={t('confirmNewPasswordPlaceholder')}
                  className={`w-full min-h-[44px] px-4 py-2.5 rounded-2xl glass-recessed text-base sm:text-sm text-[#111827] placeholder:text-gray-400 focus:bg-white/85 focus:outline-none focus:ring-2 transition-all ${
                    passwordFieldErrors.confirm_password
                      ? 'border-red-400 focus:ring-red-500/25'
                      : 'focus:ring-emerald-500/30'
                  }`}
                  required
                />
                {passwordFieldErrors.confirm_password && (
                  <p id={`${formBaseId}-confirm-pwd-err`} className="mt-1.5 text-xs font-medium text-red-700">
                    {passwordFieldErrors.confirm_password}
                  </p>
                )}
              </div>
              <button
                type="submit"
                disabled={savingPassword}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium glass-btn-secondary disabled:opacity-60 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                <span>{savingPassword ? t('updatingPasswordBtn') : t('updatePasswordBtn')}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Crop Modal */}
      <Modal
        open={modalOpen}
        onClose={() => !savingCrop && setModalOpen(false)}
        labelledBy={cropModalTitleId}
      >
        <div className="sticky top-0 z-10 bg-white/85 backdrop-blur-2xl px-6 pt-5 pb-3.5 border-b border-slate-200/70 flex items-center justify-between">
          <h2 id={cropModalTitleId} className="text-lg font-bold text-[#111827] tracking-tight">
            {editingCrop ? `${t('editBtn')} ${cropLabel(editingCrop, lang)}` : t('addNewCropBtn')}
          </h2>
          <button
            type="button"
            onClick={() => !savingCrop && setModalOpen(false)}
            className="w-11 h-11 -mr-1.5 inline-flex items-center justify-center rounded-full bg-slate-100/80 hover:bg-slate-200/80 border border-slate-200/70 text-slate-600 transition-colors focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
            aria-label={t('closeModalAria')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSaveCrop} noValidate className="p-6 pt-4 space-y-4">
          {outlierPrompt?.scope === 'modal' && (
            <div
              role="alert"
              className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 space-y-3"
            >
              <div className="flex items-start gap-2 text-sm text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  {t('priceOutlierPrompt', {
                    price: formatCurrency(outlierPrompt.median),
                    unit: tUnit(outlierPrompt.unit),
                  })}
                </span>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOutlierPrompt(null)}
                  className="min-h-[44px] px-4 py-2 rounded-full text-xs font-medium glass-btn-secondary cursor-pointer"
                >
                  {t('cancelBtn')}
                </button>
                <button
                  type="button"
                  disabled={savingCrop}
                  onClick={() => submitModalCrop(true)}
                  className="min-h-[44px] px-4 py-2 rounded-full text-xs font-medium glass-btn-primary disabled:opacity-60 cursor-pointer"
                >
                  {t('confirmPriceBtn')}
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor={`${formBaseId}-crop-picker`}
                className="block text-xs font-medium text-[#4B5563] mb-1"
              >
                {t('cropLabelField')}
              </label>
              <CropPicker
                id={`${formBaseId}-crop-picker`}
                crops={catalogCrops}
                value={cropForm.catalog_key}
                ariaLabel={t('cropLabelField')}
                ariaDescribedBy={cropFieldErrors.catalog_key ? `${formBaseId}-crop-picker-err` : undefined}
                ariaInvalid={Boolean(cropFieldErrors.catalog_key)}
                onSelectCatalog={(item) => {
                  setOutlierPrompt(null);
                  setCropFieldErrors((pe) => ({ ...pe, catalog_key: '', crop_name: '' }));
                  setCropForm((f) => ({
                    ...f,
                    catalog_key: item.key,
                    crop_name: item.name_en,
                    category: item.category,
                    unit: item.default_unit,
                  }));
                }}
                onSelectOther={() => {
                  setOutlierPrompt(null);
                  setCropFieldErrors((pe) => ({ ...pe, catalog_key: '' }));
                  setCropForm((f) => ({
                    ...f,
                    catalog_key: '__other__',
                    crop_name: f.catalog_key === '__other__' ? f.crop_name : '',
                  }));
                }}
              />
              {cropFieldErrors.catalog_key && (
                <p id={`${formBaseId}-crop-picker-err`} className="mt-1.5 text-xs font-medium text-red-700">
                  {cropFieldErrors.catalog_key}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor={`${formBaseId}-crop-category`}
                className="block text-xs font-medium text-[#4B5563] mb-1"
              >
                {t('categoryLabel')}
              </label>
              <NativeSelect
                id={`${formBaseId}-crop-category`}
                value={cropForm.category}
                disabled={Boolean(cropForm.catalog_key && cropForm.catalog_key !== '__other__')}
                onChange={(val) => setCropForm((f) => ({ ...f, category: val }))}
                ariaLabel={t('categoryLabel')}
                className="w-full"
                options={CROP_CATEGORIES.map((cat) => ({
                  value: cat,
                  label: tCategory(cat),
                }))}
              />
              {Boolean(cropForm.catalog_key && cropForm.catalog_key !== '__other__') && (
                <p className="mt-1 text-[11px] text-[#4B5563]">{t('catalogAutoFilledHint')}</p>
              )}
            </div>
          </div>

          {cropForm.catalog_key === '__other__' && (
            <div>
              <label
                htmlFor={`${formBaseId}-custom-crop`}
                className="block text-xs font-medium text-[#4B5563] mb-1"
              >
                {t('customCropNameLabel')}
              </label>
              <input
                id={`${formBaseId}-custom-crop`}
                type="text"
                maxLength={60}
                value={cropForm.crop_name}
                aria-describedby={cropFieldErrors.crop_name ? `${formBaseId}-custom-crop-err` : undefined}
                aria-invalid={Boolean(cropFieldErrors.crop_name)}
                onChange={(e) => {
                  setCropForm((f) => ({ ...f, crop_name: e.target.value }));
                  if (cropFieldErrors.crop_name) {
                    setCropFieldErrors((pe) => ({ ...pe, crop_name: '' }));
                  }
                }}
                placeholder={t('customCropNamePlaceholder')}
                className={`w-full min-h-[44px] px-3.5 py-2 rounded-2xl glass-recessed text-base sm:text-sm text-[#111827] focus:bg-white/85 focus:outline-none focus:ring-2 transition-all ${
                  cropFieldErrors.crop_name
                    ? 'border-red-400 focus:ring-red-500/25'
                    : 'focus:ring-emerald-500/30'
                }`}
                required
              />
              {cropFieldErrors.crop_name && (
                <p id={`${formBaseId}-custom-crop-err`} className="mt-1.5 text-xs font-medium text-red-700">
                  {cropFieldErrors.crop_name}
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label
                htmlFor={`${formBaseId}-crop-price`}
                className="block text-xs font-medium text-[#4B5563] mb-1"
              >
                {t('priceRupeeLabel')}
              </label>
              <input
                id={`${formBaseId}-crop-price`}
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                max="1000000"
                value={cropForm.price}
                aria-describedby={cropFieldErrors.price ? `${formBaseId}-crop-price-err` : undefined}
                aria-invalid={Boolean(cropFieldErrors.price)}
                onChange={(e) => {
                  setOutlierPrompt(null);
                  setCropForm((f) => ({ ...f, price: e.target.value }));
                  if (cropFieldErrors.price) {
                    setCropFieldErrors((pe) => ({ ...pe, price: '' }));
                  }
                }}
                className={`w-full min-h-[44px] px-3.5 py-2 rounded-2xl glass-recessed text-base sm:text-sm text-[#111827] tabular-nums focus:bg-white/85 focus:outline-none focus:ring-2 transition-all ${
                  cropFieldErrors.price
                    ? 'border-red-400 focus:ring-red-500/25'
                    : 'focus:ring-emerald-500/30'
                }`}
                required
              />
              {cropFieldErrors.price && (
                <p id={`${formBaseId}-crop-price-err`} className="mt-1.5 text-xs font-medium text-red-700">
                  {cropFieldErrors.price}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor={`${formBaseId}-crop-qty`}
                className="block text-xs font-medium text-[#4B5563] mb-1"
              >
                {t('quantityLabel')}
              </label>
              <input
                id={`${formBaseId}-crop-qty`}
                type="number"
                inputMode="decimal"
                step="0.1"
                min="0"
                max="1000000"
                value={cropForm.quantity}
                aria-describedby={cropFieldErrors.quantity ? `${formBaseId}-crop-qty-err` : undefined}
                aria-invalid={Boolean(cropFieldErrors.quantity)}
                onChange={(e) => handleQuantityChange(e.target.value)}
                className={`w-full min-h-[44px] px-3.5 py-2 rounded-2xl glass-recessed text-base sm:text-sm text-[#111827] tabular-nums focus:bg-white/85 focus:outline-none focus:ring-2 transition-all ${
                  cropFieldErrors.quantity
                    ? 'border-red-400 focus:ring-red-500/25'
                    : 'focus:ring-emerald-500/30'
                }`}
                required
              />
              {cropFieldErrors.quantity && (
                <p id={`${formBaseId}-crop-qty-err`} className="mt-1.5 text-xs font-medium text-red-700">
                  {cropFieldErrors.quantity}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor={`${formBaseId}-crop-unit`}
                className="block text-xs font-medium text-[#4B5563] mb-1"
              >
                {t('unitLabel')}
              </label>
              <NativeSelect
                id={`${formBaseId}-crop-unit`}
                value={cropForm.unit}
                onChange={(val) => {
                  setOutlierPrompt(null);
                  setCropForm((f) => ({ ...f, unit: val }));
                }}
                ariaLabel={t('unitLabel')}
                className="w-full"
                options={['kg', 'quintal', 'dozen', 'bunch', 'litre'].map((u) => ({
                  value: u,
                  label: tUnit(u),
                }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor={`${formBaseId}-crop-status`}
                className="block text-xs font-medium text-[#4B5563] mb-1"
              >
                {t('availabilityStatusLabel')}
              </label>
              <NativeSelect
                id={`${formBaseId}-crop-status`}
                value={
                  Number(cropForm.quantity) <= 0 && cropForm.quantity !== ''
                    ? 'Sold Out'
                    : cropForm.status
                }
                disabled={Number(cropForm.quantity) <= 0 && cropForm.quantity !== ''}
                onChange={(val) => setCropForm((f) => ({ ...f, status: val }))}
                ariaLabel={t('availabilityStatusLabel')}
                className="w-full"
                options={STATUS_OPTIONS.map((s) => ({
                  value: s,
                  label: tStatus(s),
                }))}
              />
            </div>
            <div>
              <label
                htmlFor={`${formBaseId}-crop-harvest`}
                className="block text-xs font-medium text-[#4B5563] mb-1"
              >
                {t('harvestDateLabel')}
              </label>
              <input
                id={`${formBaseId}-crop-harvest`}
                type="date"
                min={minHarvestDate}
                max={today}
                value={cropForm.harvest_date}
                aria-describedby={cropFieldErrors.harvest_date ? `${formBaseId}-crop-harvest-err` : undefined}
                aria-invalid={Boolean(cropFieldErrors.harvest_date)}
                onChange={(e) => {
                  setCropForm((f) => ({ ...f, harvest_date: e.target.value }));
                  if (cropFieldErrors.harvest_date) {
                    setCropFieldErrors((pe) => ({ ...pe, harvest_date: '' }));
                  }
                }}
                className={`w-full min-h-[44px] px-3.5 py-2 rounded-2xl glass-recessed text-base sm:text-sm text-[#111827] focus:bg-white/85 focus:outline-none focus:ring-2 transition-all ${
                  cropFieldErrors.harvest_date
                    ? 'border-red-400 focus:ring-red-500/25'
                    : 'focus:ring-emerald-500/30'
                }`}
                required
              />
              {cropFieldErrors.harvest_date && (
                <p id={`${formBaseId}-crop-harvest-err`} className="mt-1.5 text-xs font-medium text-red-700">
                  {cropFieldErrors.harvest_date}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor={`${formBaseId}-crop-market`}
              className="block text-xs font-medium text-[#4B5563] mb-1"
            >
              {t('marketLocationLabel')}
            </label>
            <MarketSelect
              id={`${formBaseId}-crop-market`}
              markets={markets}
              value={cropForm.market_location}
              isOther={cropForm.market_is_other}
              ariaLabel={t('marketLocationLabel')}
              ariaDescribedBy={cropFieldErrors.market_location ? `${formBaseId}-crop-market-err` : undefined}
              ariaInvalid={Boolean(cropFieldErrors.market_location)}
              onChange={({ market_location, market_is_other }) => {
                setCropForm((f) => ({ ...f, market_location, market_is_other }));
                if (cropFieldErrors.market_location) {
                  setCropFieldErrors((pe) => ({ ...pe, market_location: '' }));
                }
              }}
            />
            {cropFieldErrors.market_location && (
              <p id={`${formBaseId}-crop-market-err`} className="mt-1.5 text-xs font-medium text-red-700">
                {cropFieldErrors.market_location}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${formBaseId}-crop-desc`}
              className="block text-xs font-medium text-[#4B5563] mb-1"
            >
              {t('descriptionOptionalLabel')}
            </label>
            <textarea
              id={`${formBaseId}-crop-desc`}
              rows={2}
              maxLength={300}
              value={cropForm.description}
              aria-describedby={cropFieldErrors.description ? `${formBaseId}-crop-desc-err` : undefined}
              aria-invalid={Boolean(cropFieldErrors.description)}
              onChange={(e) => {
                setCropForm((f) => ({ ...f, description: e.target.value }));
                if (cropFieldErrors.description) {
                  setCropFieldErrors((pe) => ({ ...pe, description: '' }));
                }
              }}
              placeholder={t('descriptionPlaceholder')}
              className={`w-full px-3.5 py-2.5 rounded-2xl glass-recessed text-base sm:text-sm text-[#111827] focus:bg-white/85 focus:outline-none focus:ring-2 transition-all ${
                cropFieldErrors.description
                  ? 'border-red-400 focus:ring-red-500/25'
                  : 'focus:ring-emerald-500/30'
              }`}
            />
            {cropFieldErrors.description && (
              <p id={`${formBaseId}-crop-desc-err`} className="mt-1.5 text-xs font-medium text-red-700">
                {cropFieldErrors.description}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={savingCrop}
              onClick={() => setModalOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-full text-sm font-medium glass-btn-secondary disabled:opacity-60 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
            >
              {t('cancelBtn')}
            </button>
            <button
              type="submit"
              disabled={savingCrop}
              className="min-h-[44px] px-5 py-2 rounded-full text-sm font-medium glass-btn-primary disabled:opacity-60 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
            >
              {savingCrop ? t('savingBtn') : editingCrop ? t('saveChangesBtn') : t('addCropBtn')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Voice Add Crop Modal */}
      <VoiceAddCropModal
        open={voiceModalOpen}
        onClose={() => setVoiceModalOpen(false)}
        catalogCrops={catalogCrops}
        markets={markets}
        farmerMarketLocation={farmer?.market_location || ''}
        onCropCreated={(created) => {
          setCrops((prev) => [created, ...prev]);
          setDrafts((prev) => ({
            ...prev,
            [created.id]: {
              price: String(created.price),
              quantity: String(created.quantity),
            },
          }));
        }}
        onSwitchToManualForm={openAddModal}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t('deleteCropConfirmTitle')}
        description={t('deleteCropConfirmDesc', {
          crop: deleteTarget ? cropLabel(deleteTarget, lang) : '',
        })}
        confirmLabel={deletingCrop ? t('deletingBtn') : t('deleteBtn')}
        cancelLabel={t('cancelBtn')}
        destructive={true}
        loading={deletingCrop}
        onCancel={() => !deletingCrop && setDeleteTarget(null)}
        onConfirm={confirmDeleteCrop}
      />
    </div>
  );
}
