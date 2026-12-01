import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { warrantyApi, claimApi, customerLinkingApi } from '../../api';
import { Warranty, Claim, Purchase } from '../../types';
import { ShieldCheck, FileText, Link2, ArrowRight, Store } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { NavyBannerDecor } from '../../components/GeometricDecor';

export const CustomerDashboard: React.FC = () => {
  const { user } = useAuth();
  const [warranties, setWarranties] = useState<Warranty[]>([]);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [pendingPurchases, setPendingPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncingPurchases, setSyncingPurchases] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [wRes, cRes, pRes] = await Promise.all([
        warrantyApi.getCustomerWarranties(0, 5),
        claimApi.getCustomerClaims(0, 5),
        customerLinkingApi.getPendingPurchases(),
      ]);
      setWarranties(wRes.content);
      setClaims(cRes.content);
      setPendingPurchases(pRes);
    } catch (err) {
      console.error('Failed to load customer dashboard data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSyncPurchases = async () => {
    try {
      setSyncingPurchases(true);
      await customerLinkingApi.syncAllPurchases();
      await fetchData();
    } catch (err) {
      console.error('Failed to link purchases', err);
    } finally {
      setSyncingPurchases(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#142344] dark:border-[#FFB020]"></div>
      </div>
    );
  }

  const activeWarrantiesCount = warranties.filter((w) => w.eligibleForClaim).length;

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#142344] dark:text-[#FAF3E3] tracking-tight">
          Welcome, {user?.name}!
        </h1>
        <p className="text-sm text-[#4D5F82] dark:text-[#B8C4DC]">
          Your global digital warranty repository across participating retailers
        </p>
      </div>

      {/* Pending Unclaimed Purchases Alert Banner */}
      {pendingPurchases.length > 0 && (
        <div className="p-4 bg-[#FAF3E3] dark:bg-[#101D38] border border-[#FFB020] rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#FFB020] text-[#142344] rounded-xl shrink-0">
              <Link2 className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-[#142344] dark:text-[#FAF3E3]">
                You have {pendingPurchases.length} unclaimed purchase{pendingPurchases.length > 1 ? 's' : ''} awaiting linking!
              </div>
              <div className="text-xs text-[#4D5F82] dark:text-[#B8C4DC]">
                A retailer registered a purchase with your email. Link it directly to your verified account with 1 click.
              </div>
            </div>
          </div>
          <button
            onClick={handleSyncPurchases}
            disabled={syncingPurchases}
            className="px-5 py-2.5 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] text-xs font-bold rounded-full transition self-start sm:self-auto shrink-0 cursor-pointer disabled:opacity-50"
          >
            {syncingPurchases ? 'Linking...' : 'Link to Account'}
          </button>
        </div>
      )}

      {/* Quick Action: Find & Link Purchases */}
      <div className="relative overflow-hidden p-5 sm:p-6 bg-[#142344] dark:bg-[#15274D] border border-[#243966] dark:border-[#FFB020]/35 rounded-3xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-sm text-[#FAF3E3]">
        <NavyBannerDecor />
        <div className="relative z-10 flex items-start sm:items-center gap-3.5">
          <div className="p-2.5 bg-[#FFB020] text-[#142344] rounded-2xl shadow-2xs shrink-0">
            <Link2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display text-sm sm:text-base font-extrabold text-[#FAF3E3] flex items-center gap-2 flex-wrap">
              <span>Bought an item using a different email address?</span>
              <span className="text-[10px] font-extrabold uppercase tracking-wider bg-[#FFB020] text-[#142344] px-2 py-0.5 rounded-full">
                New
              </span>
            </h3>
            <p className="text-xs text-[#C4CEDF] mt-0.5">
              Search purchases made with alternative emails, verify ownership via OTP, and link them to your wallet.
            </p>
          </div>
        </div>
        <Link
          to="/customer/find-purchases"
          className="relative z-10 px-5 py-2.5 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] rounded-full text-xs font-bold transition-all flex items-center gap-1.5 self-start sm:self-auto shrink-0 shadow-xs hover:-translate-y-0.5"
        >
          Find &amp; Link Purchases <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 xl:gap-5">
        <div className="bg-[#FAF3E3] dark:bg-[#101D38] p-5 rounded-2xl border border-[#E0CFAF] dark:border-[#263C6E] shadow-xs flex items-center justify-between min-w-0">
          <div className="min-w-0 pr-2">
            <span className="text-xs font-bold text-[#556585] dark:text-[#98A7C4] uppercase tracking-wider block truncate">Active Warranties</span>
            <div className="font-display text-3xl font-extrabold text-[#142344] dark:text-[#FAF3E3] mt-1">{activeWarrantiesCount}</div>
            <div className="text-xs text-emerald-700 dark:text-emerald-400 mt-1 font-semibold truncate">Eligible for service claims</div>
          </div>
          <div className="p-3 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 rounded-2xl shrink-0">
            <ShieldCheck className="w-5 h-5 xl:w-6 xl:h-6" />
          </div>
        </div>

        <div className="bg-[#FAF3E3] dark:bg-[#101D38] p-5 rounded-2xl border border-[#E0CFAF] dark:border-[#263C6E] shadow-xs flex items-center justify-between min-w-0">
          <div className="min-w-0 pr-2">
            <span className="text-xs font-bold text-[#556585] dark:text-[#98A7C4] uppercase tracking-wider block truncate">Total Warranties</span>
            <div className="font-display text-3xl font-extrabold text-[#142344] dark:text-[#FAF3E3] mt-1">{warranties.length}</div>
            <div className="text-xs text-[#556585] dark:text-[#98A7C4] mt-1 truncate">Multi-retailer records</div>
          </div>
          <div className="p-3 bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#142344] dark:text-[#FFB020] rounded-2xl shrink-0">
            <Store className="w-5 h-5 xl:w-6 xl:h-6" />
          </div>
        </div>

        <div className="bg-[#FAF3E3] dark:bg-[#101D38] p-5 rounded-2xl border border-[#E0CFAF] dark:border-[#263C6E] shadow-xs flex items-center justify-between min-w-0">
          <div className="min-w-0 pr-2">
            <span className="text-xs font-bold text-[#556585] dark:text-[#98A7C4] uppercase tracking-wider block truncate">Warranty Claims</span>
            <div className="font-display text-3xl font-extrabold text-[#142344] dark:text-[#FAF3E3] mt-1">{claims.length}</div>
            <div className="text-xs text-[#556585] dark:text-[#98A7C4] mt-1 truncate">Tracked in real-time</div>
          </div>
          <div className="p-3 bg-[#FFF1D2] dark:bg-[#2A2618] text-[#B87300] dark:text-[#FFB020] rounded-2xl shrink-0">
            <FileText className="w-5 h-5 xl:w-6 xl:h-6" />
          </div>
        </div>
      </div>

      {/* Recent Digital Warranties */}
      <div className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl border border-[#E0CFAF] dark:border-[#263C6E] shadow-xs p-5 xl:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-extrabold text-[#142344] dark:text-[#FAF3E3]">Your Active Digital Warranties</h2>
          <Link
            to="/customer/warranties"
            className="text-xs font-bold text-[#142344] dark:text-[#FFB020] hover:underline flex items-center gap-1"
          >
            View all warranties <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {warranties.length === 0 ? (
          <div className="text-center py-8 text-[#556585] dark:text-[#98A7C4] text-sm">
            No digital warranties linked yet. Any retail purchases made with your email are automatically synced to your account.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-4">
            {warranties.map((w) => (
              <div
                key={w.id}
                className="p-4 rounded-2xl border border-[#E0CFAF] dark:border-[#2B4378] bg-[#F3E5C6]/70 dark:bg-[#16274B] hover:border-[#142344]/40 dark:hover:border-[#FFB020]/60 transition space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-display font-bold text-[#142344] dark:text-[#FAF3E3] text-sm">{w.productName}</span>
                    <div className="text-xs text-[#4D5F82] dark:text-[#B8C4DC]">Retailer: {w.retailerBusinessName}</div>
                    {w.serialNumber && (
                      <div className="text-[11px] font-mono font-semibold text-[#36486B] dark:text-[#C4CEDF] mt-0.5">
                        S/N: {w.serialNumber}
                      </div>
                    )}
                  </div>
                  {w.eligibleForClaim ? (
                    <span className="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0">
                      ACTIVE
                    </span>
                  ) : (
                    <span className="bg-[#FFB020]/25 text-[#8F5800] dark:text-[#FFB020] border border-[#FFB020]/40 text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0">
                      EXPIRED
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs text-[#4D5F82] dark:text-[#B8C4DC] pt-2.5 border-t border-[#DFCFAE] dark:border-[#243966]">
                  <span>Expires: <strong className="text-[#142344] dark:text-[#FAF3E3]">{w.expiryDate}</strong></span>
                  <Link
                    to={`/verify/${w.qrToken}`}
                    className="text-[#142344] dark:text-[#FFB020] font-bold hover:underline"
                  >
                    View QR Token &rarr;
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
