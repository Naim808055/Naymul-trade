import React, { useCallback, useEffect, useState } from 'react';
import {
  Download,
  ExternalLink,
  KeyRound,
  LogOut,
  MessageSquarePlus,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { MagneticButton, SpotlightCard } from '../components/Effects';
import { ProductCover } from '../components/ProductCover';

export default function AccessPage() {
  const {
    query,
    navigate,
    licenseToken,
    setLicenseToken,
    licenseInfo,
    refreshLicense,
    signOutLicense,
    toast,
  } = useStore();

  const [keyInput, setKeyInput] = useState(query.get('key')?.toUpperCase() || '');
  const [activating, setActivating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const activateKey = useCallback(
    async (rawKey: string) => {
      const clean = rawKey.trim().toUpperCase();
      if (!clean) return;
      setActivating(true);
      setErrorMsg('');
      try {
        const res = await fetch('/api/license/activate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(licenseToken ? { 'X-License-Token': licenseToken } : {}),
          },
          credentials: 'include',
          body: JSON.stringify({ key: clean }),
        });
        const data = await res.json();
        if (!data.ok) {
          setErrorMsg(data.error || 'Could not unlock this license key.');
        } else {
          if (data.sessionToken) setLicenseToken(data.sessionToken);
          await refreshLicense(data.sessionToken);
          toast('License unlocked! Welcome to your library.', 'mint');
        }
      } catch {
        setErrorMsg('Network error verifying license key.');
      } finally {
        setActivating(false);
      }
    },
    [licenseToken, refreshLicense, setLicenseToken, toast]
  );

  useEffect(() => {
    const qKey = query.get('key');
    if (qKey && !licenseInfo?.authenticated) {
      setKeyInput(qKey.toUpperCase());
      void activateKey(qKey);
    }
  }, [query, licenseInfo?.authenticated, activateKey]);

  const handleDownload = async (productId: string, defaultName: string) => {
    setDownloadingId(productId);
    try {
      const res = await fetch(`/api/download/${encodeURIComponent(productId)}`, {
        headers: licenseToken ? { 'X-License-Token': licenseToken } : {},
        credentials: 'include',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Download blocked.' }));
        toast(err.error || 'Download failed.', 'red');
        if (res.status === 401 || res.status === 403) {
          await refreshLicense();
        }
        return;
      }
      const blob = await res.blob();
      const disp = res.headers.get('Content-Disposition') || '';
      const match = /filename="([^"]+)"/.exec(disp);
      const filename = match?.[1] || defaultName || `${productId}.txt`;

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast(`Downloaded ${filename}`, 'mint');
      await refreshLicense();
    } catch {
      toast('Error downloading file.', 'red');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="text-xs text-[#7c978d]">
        <button onClick={() => navigate('/')} className="hover:text-[#74ef9e] cursor-pointer">Home</button>
        {' / '}
        <span>Pro Access</span>
      </div>
      <p className="mt-2 text-xs font-semibold tracking-wider text-[#35d6a1]">YOUR PURCHASES</p>
      <h1 className="font-display mt-1 text-3xl sm:text-5xl font-bold text-[#eef5f0]">
        Pro Access &amp; <span className="text-[#ffd479]">Downloads</span>
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-[#95b0a5]">
        Enter the license key issued for your approved order to open NAYMUL TRADE PRO and download your purchased digital resources.
      </p>

      {!licenseInfo?.authenticated ? (
        <div className="mx-auto mt-10 max-w-2xl rounded-[24px] border border-[#3a331d] bg-[#081519] p-6 sm:p-10 text-center shadow-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#4a3e1f] bg-[#1a1508] text-[#ffd479]">
            <KeyRound className="w-7 h-7" />
          </div>
          <h2 className="mt-5 text-2xl font-bold text-[#eef5f0]">Enter your license key</h2>
          <p className="mt-1.5 text-xs text-[#90aba0]">
            Looks like <strong className="font-mono-num text-[#d7efe4]">NTP-XXXX-XXXX-XXXX</strong>
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void activateKey(keyInput);
            }}
            className="mt-6 flex flex-col sm:flex-row gap-3 justify-center"
          >
            <input
              required
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value.toUpperCase())}
              placeholder="NTP - XXXX - XXXX - XXXX"
              className="font-mono-num flex-1 rounded-xl border border-[#22423b] bg-[#061015] px-4 py-3.5 text-center text-base tracking-widest text-[#eef5f0] placeholder:text-[#4e675e] focus:border-[#ffd479] focus:outline-none"
            />
            <MagneticButton type="submit" disabled={activating} variant="gold">
              {activating ? 'Unlocking...' : 'Unlock'}
            </MagneticButton>
          </form>

          {errorMsg && (
            <div className="mt-4 rounded-xl border border-red-500/35 bg-red-950/35 px-4 py-3 text-xs text-red-200">
              {errorMsg}
            </div>
          )}

          <p className="mt-6 text-xs text-[#7c978d]">
            Don&apos;t have a key yet?{' '}
            <button onClick={() => navigate('/pro')} className="text-[#ffd479] hover:underline cursor-pointer">
              Get PRO
            </button>{' '}
            or{' '}
            <button onClick={() => navigate('/shop')} className="text-[#ffd479] hover:underline cursor-pointer">
              visit the shop
            </button>
            . Already placed an order?{' '}
            <button onClick={() => navigate('/order')} className="text-[#74ef9e] hover:underline cursor-pointer">
              Check order status
            </button>
            .
          </p>
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {/* Active Session Summary */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-[#234d40] bg-[#091a1d] p-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#74ef9e]">
                <ShieldCheck className="w-4 h-4" />
                <span>ACTIVE LICENSE SESSION</span>
              </div>
              <div className="text-lg font-bold text-[#eef5f0]">
                Welcome, {licenseInfo.customerName}
              </div>
              <div className="font-mono-num text-xs text-[#9cb5aa]">
                Key: <span className="text-[#ffd479]">{licenseInfo.licenseKey}</span> · Devices:{' '}
                {licenseInfo.devicesUsed}/{licenseInfo.maxDevices}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => navigate('/shop')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#21423b] bg-[#061015] px-3.5 py-2 text-xs font-semibold text-[#c5dcd1] hover:border-[#35d6a1] cursor-pointer"
              >
                <MessageSquarePlus className="w-3.5 h-3.5 text-[#74ef9e]" />
                <span>Add More Products</span>
              </button>
              <button
                onClick={() => void signOutLicense()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-950/25 px-3.5 py-2 text-xs font-semibold text-red-200 hover:bg-red-950/50 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          </div>

          {/* Open PRO App Card */}
          {licenseInfo.hasPro && (
            <div
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5 rounded-2xl border border-[#4a3e1f] p-6"
              style={{
                background:
                  'radial-gradient(circle at 80% 50%, rgba(230,182,90,0.16), transparent 55%), #0a181c',
              }}
            >
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ffd479]">
                  <Sparkles className="w-4 h-4" /> NAYMUL TRADE PRO UNLOCKED
                </div>
                <h2 className="font-display text-2xl font-bold text-[#eef5f0]">
                  Launch Your PRO Trading Workspace
                </h2>
                <p className="text-xs text-[#9cb5aa]">
                  Dashboard, P/L calendar, equity analytics, multiple journals, notebook, CSV import &amp; JSON backup.
                </p>
              </div>
              <MagneticButton variant="gold" onClick={() => navigate('/pro-app')}>
                <span>Open PRO App</span>
                <ExternalLink className="w-4 h-4" />
              </MagneticButton>
            </div>
          )}

          {/* Library Downloads */}
          <div>
            <h2 className="font-display text-2xl font-bold text-[#eef5f0]">
              My Library ({licenseInfo.library.length})
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {licenseInfo.library.map((item) => {
                const usedCount = licenseInfo.downloadCounts?.[item.id] ?? 0;
                const maxDl = licenseInfo.maxDownloads ?? 10;
                return (
                  <SpotlightCard key={item.id} className="p-4 flex flex-col justify-between">
                    <div>
                      <ProductCover product={item} aspect="aspect-[4/3]" />
                      <div className="mt-3.5">
                        <div className="text-[11px] font-semibold text-[#74ef9e]">{item.category}</div>
                        <h3 className="mt-1 text-base font-semibold text-[#eef5f0]">{item.name}</h3>
                        <p className="mt-1 text-xs text-[#8da89d] line-clamp-2">{item.short_text}</p>
                      </div>
                    </div>

                    <div className="mt-4 border-t border-[#162e2a] pt-3">
                      {item.type === 'pro' ? (
                        <MagneticButton
                          variant="gold"
                          onClick={() => navigate('/pro-app')}
                          className="w-full !py-2.5 !text-xs"
                        >
                          <span>Open PRO Workspace</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </MagneticButton>
                      ) : item.has_file ? (
                        <div className="space-y-2">
                          <MagneticButton
                            variant="mint"
                            disabled={downloadingId === item.id}
                            onClick={() => void handleDownload(item.id, item.file_original_name)}
                            className="w-full !py-2.5 !text-xs"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>
                              {downloadingId === item.id ? 'Preparing...' : 'Download File'}
                            </span>
                          </MagneticButton>
                          <div className="font-mono-num text-center text-[11px] text-[#779287]">
                            Downloads used: {usedCount}
                            {maxDl > 0 ? ` / ${maxDl}` : ' (unlimited)'}
                          </div>
                        </div>
                      ) : (
                        <div className="text-center text-xs text-[#829d92] py-2">
                          Bundle container — individual files unlocked in your library
                        </div>
                      )}
                    </div>
                  </SpotlightCard>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
