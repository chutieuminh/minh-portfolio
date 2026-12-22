'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ImagePlus, Plus, Save, Trash2 } from 'lucide-react';
import { apiClient, peekViewCache, setViewCache } from '@/lib/api/client';
import { UPLOAD_CONSTRAINTS } from '@/lib/api/config';
import { useI18n } from '@/lib/i18n/context';
import type { AvailabilityStatus, Profile } from '@/types/domain';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminCardHeader, AdminNotice, type AdminNoticeState } from '@/components/admin/AdminUi';
import { Button, Card, ErrorState, Input, LoadingSkeleton, Select, Textarea } from '@/components/ui/Primitives';

export default function AdminProfilePage() {
  const { locale, t } = useI18n();
  const vi = locale === 'vi';
  const [profile, setProfile] = useState<Profile | null>(() => peekViewCache<Profile>('admin:profile') ?? null);
  const [loading, setLoading] = useState(() => !peekViewCache<Profile>('admin:profile'));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<AdminNoticeState | null>(null);
  const avatarInput = useRef<HTMLInputElement>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  useEffect(() => {
    if (avatarPreview) return () => URL.revokeObjectURL(avatarPreview);
  }, [avatarPreview]);

  const loadProfile = useCallback(async () => {
    const hasCache = Boolean(peekViewCache<Profile>('admin:profile'));
    if (!hasCache) setLoading(true);
    setLoadError(null);
    try {
      setProfile(setViewCache('admin:profile', await apiClient.getAdminProfile()));
    } catch (error) {
      if (!hasCache) setLoadError(error instanceof Error ? error.message : t.common.errorFallback);
    } finally {
      setLoading(false);
    }
  }, [t.common.errorFallback]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file || saving || uploadingAvatar) return;
    setAvatarError(null);
    if (!['image/png', 'image/jpeg'].includes(file.type) ||
        file.size === 0 || file.size > UPLOAD_CONSTRAINTS.maxFileSizeBytes) {
      setAvatarError(vi ? 'Chọn ảnh PNG hoặc JPG tối đa 10 MB.' : 'Choose a PNG or JPG image up to 10 MB.');
      return;
    }

    setUploadingAvatar(true);
    setNotice(null);
    try {
      const asset = await apiClient.uploadMediaAsset(file, 'public', 'profile');
      setAvatarPreview(URL.createObjectURL(file));
      setProfile(current => current ? { ...current, avatarId: asset.id, avatarUrl: asset.url } : current);
    } catch (error) {
      setAvatarError(error instanceof Error ? error.message : t.common.errorFallback);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || saving || uploadingAvatar) return;
    setSaving(true);
    setNotice(null);
    try {
      const updated = await apiClient.updateProfile({
        ...profile,
        socialLinks: (profile.socialLinks ?? []).filter((l) => l.label.trim() && l.url.trim()),
        isPlaceholder: false,
      });
      setProfile(setViewCache('admin:profile', updated));
      setAvatarPreview(null);
      setNotice({ variant: 'info', message: 'Profile saved.' });
    } catch (error) {
      setNotice({
        variant: 'error',
        message: error instanceof Error ? error.message : t.common.errorFallback,
      });
    } finally {
      setSaving(false);
    }
  };

  const avatarSrc = avatarPreview ?? profile?.avatarUrl;

  return (
    <AdminShell
      title={t.admin.nav.profile}
      subtitle="Bilingual public identity, availability, and contact links"
      actions={
        profile ? (
          <Button type="submit" form="admin-profile-form" size="sm" disabled={saving || uploadingAvatar}>
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving...' : t.common.save}</span>
          </Button>
        ) : undefined
      }
    >
      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : loadError || !profile ? (
        <ErrorState
          title={t.common.errorTitle}
          message={loadError ?? t.common.errorFallback}
          onRetry={loadProfile}
          retryLabel={t.common.retry}
        />
      ) : (
        <form id="admin-profile-form" onSubmit={handleSave} className="max-w-5xl space-y-5">
          {notice && <AdminNotice message={notice.message} variant={notice.variant} />}

          {/* Section 1: Identity & Avatar */}
          <Card className="space-y-5">
            <AdminCardHeader eyebrow={vi ? 'Danh tính & Ảnh đại diện' : 'Identity & Profile Photo'} />

            <div role="group" aria-labelledby="profile-avatar-label" className="space-y-2">
              <p id="profile-avatar-label" className="text-xs font-medium">{vi ? 'Ảnh đại diện' : 'Profile Photo'}</p>
              <input
                ref={avatarInput}
                type="file"
                accept="image/png,image/jpeg"
                hidden
                disabled={saving || uploadingAvatar}
                onChange={handleAvatarUpload}
              />
              <div className="flex flex-wrap items-center gap-3">
                {avatarSrc && (
                  <Image src={avatarSrc} alt={vi ? 'Xem trước ảnh đại diện' : 'Profile photo preview'}
                    width={64} height={64} unoptimized className="size-16 rounded-full border border-border-subtle object-cover" />
                )}
                <Button type="button" size="sm" variant="secondary" disabled={saving || uploadingAvatar}
                  onClick={() => avatarInput.current?.click()}>
                  <ImagePlus className="h-3.5 w-3.5" />
                  {vi ? 'Tải ảnh lên' : 'Upload photo'}
                </Button>
                {avatarSrc && (
                  <Button type="button" size="sm" variant="ghost" disabled={saving || uploadingAvatar}
                    onClick={() => {
                      setAvatarPreview(null);
                      setAvatarError(null);
                      setNotice(null);
                      setProfile({ ...profile, avatarId: null, avatarUrl: null });
                    }}>
                    {vi ? 'Bỏ ảnh' : 'Remove photo'}
                  </Button>
                )}
              </div>
              <p role="status" className="text-[11px] text-fg-muted">
                {uploadingAvatar
                  ? (vi ? 'Đang tải ảnh…' : 'Uploading photo…')
                  : avatarPreview
                    ? (vi ? 'Bấm Lưu thay đổi để áp dụng ảnh.' : 'Save changes to apply the photo.')
                    : 'PNG, JPG · ≤ 10 MB'}
              </p>
              {avatarError && <p role="alert" className="text-xs text-fg-secondary">{avatarError}</p>}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium">Full Name</label>
                <Input
                  value={profile.fullName}
                  onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium">Availability Status</label>
                <Select
                  value={profile.availability}
                  onChange={(e) =>
                    setProfile({ ...profile, availability: e.target.value as AvailabilityStatus })
                  }
                >
                  <option value="open_to_work">Open to Work</option>
                  <option value="available_for_freelance">Available for Freelance</option>
                  <option value="busy">Currently Engaged</option>
                  <option value="unavailable">Not Available</option>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium">Title (EN)</label>
                <Input
                  aria-label="Title (en)"
                  placeholder="Full-stack Web Developer"
                  value={profile.title.en}
                  onChange={(e) =>
                    setProfile({ ...profile, title: { ...profile.title, en: e.target.value } })
                  }
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium">Title (VI)</label>
                <Input
                  aria-label="Title (vi)"
                  placeholder="Lập trình viên Web Full-stack"
                  value={profile.title.vi}
                  onChange={(e) =>
                    setProfile({ ...profile, title: { ...profile.title, vi: e.target.value } })
                  }
                />
              </div>
            </div>
          </Card>

          {/* Section 2: Headline & Biography */}
          <Card className="space-y-4">
            <AdminCardHeader eyebrow={vi ? 'Tiêu đề & Giới thiệu' : 'Headline & Biography'} />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium">Headline (EN)</label>
                <Input
                  value={profile.headline.en}
                  onChange={(e) =>
                    setProfile({ ...profile, headline: { ...profile.headline, en: e.target.value } })
                  }
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium">Headline (VI)</label>
                <Input
                  value={profile.headline.vi}
                  onChange={(e) =>
                    setProfile({ ...profile, headline: { ...profile.headline, vi: e.target.value } })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium">Short Bio (EN)</label>
                <Textarea
                  rows={3}
                  value={profile.shortBio.en}
                  onChange={(e) =>
                    setProfile({ ...profile, shortBio: { ...profile.shortBio, en: e.target.value } })
                  }
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium">Short Bio (VI)</label>
                <Textarea
                  rows={3}
                  value={profile.shortBio.vi}
                  onChange={(e) =>
                    setProfile({ ...profile, shortBio: { ...profile.shortBio, vi: e.target.value } })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium">Long Bio (EN)</label>
                <Textarea
                  rows={4}
                  aria-label="Long bio (en)"
                  placeholder="Detailed bio in English"
                  value={profile.longBio.en}
                  onChange={(e) =>
                    setProfile({ ...profile, longBio: { ...profile.longBio, en: e.target.value } })
                  }
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium">Long Bio (VI)</label>
                <Textarea
                  rows={4}
                  aria-label="Long bio (vi)"
                  placeholder="Giới thiệu chi tiết bằng tiếng Việt"
                  value={profile.longBio.vi}
                  onChange={(e) =>
                    setProfile({ ...profile, longBio: { ...profile.longBio, vi: e.target.value } })
                  }
                />
              </div>
            </div>
          </Card>

          {/* Section 3: Contact & Location */}
          <Card className="space-y-4">
            <AdminCardHeader eyebrow={vi ? 'Liên hệ & Địa điểm' : 'Contact & Location'} />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium">Email</label>
                <Input
                  type="email"
                  value={profile.email}
                  onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium">GitHub Username</label>
                <Input
                  value={profile.githubUsername}
                  onChange={(e) => setProfile({ ...profile, githubUsername: e.target.value })}
                  placeholder="e.g. tranngocminh"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium">GitHub URL</label>
                <Input
                  type="url"
                  value={profile.githubUrl}
                  onChange={(e) => setProfile({ ...profile, githubUrl: e.target.value })}
                  placeholder="https://github.com/username"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium">LinkedIn URL</label>
                <Input
                  type="url"
                  value={profile.linkedinUrl}
                  onChange={(e) => setProfile({ ...profile, linkedinUrl: e.target.value })}
                  placeholder="https://linkedin.com/in/username"
                />
              </div>
            </div>

            <div className="space-y-3 border-t border-border-subtle pt-4">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-medium">
                  {vi ? 'Liên kết mạng xã hội khác (Facebook, Instagram, Telegram...)' : 'Other Social Links'}
                </label>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={(profile.socialLinks?.length ?? 0) >= 12}
                  onClick={() =>
                    setProfile({
                      ...profile,
                      socialLinks: [...(profile.socialLinks ?? []), { label: '', url: '' }],
                    })
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{vi ? 'Thêm liên kết' : 'Add link'}</span>
                </Button>
              </div>
              {(profile.socialLinks?.length ?? 0) > 0 && (
                <div className="space-y-2">
                  {(profile.socialLinks ?? []).map((link, idx) => (
                    <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-[180px_1fr_auto]">
                      <Input
                        placeholder="Facebook / Instagram"
                        aria-label={`Social label #${idx + 1}`}
                        value={link.label}
                        onChange={(e) =>
                          setProfile({
                            ...profile,
                            socialLinks: (profile.socialLinks ?? []).map((entry, i) =>
                              i === idx ? { ...entry, label: e.target.value } : entry,
                            ),
                          })
                        }
                      />
                      <Input
                        type="url"
                        placeholder="https://..."
                        aria-label={`Social URL #${idx + 1}`}
                        value={link.url}
                        onChange={(e) =>
                          setProfile({
                            ...profile,
                            socialLinks: (profile.socialLinks ?? []).map((entry, i) =>
                              i === idx ? { ...entry, url: e.target.value } : entry,
                            ),
                          })
                        }
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-label={`Remove social link #${idx + 1}`}
                        onClick={() =>
                          setProfile({
                            ...profile,
                            socialLinks: (profile.socialLinks ?? []).filter((_, i) => i !== idx),
                          })
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium">Location (EN)</label>
                <Input
                  value={profile.location.en}
                  onChange={(e) =>
                    setProfile({ ...profile, location: { ...profile.location, en: e.target.value } })
                  }
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium">Location (VI)</label>
                <Input
                  value={profile.location.vi}
                  onChange={(e) =>
                    setProfile({ ...profile, location: { ...profile.location, vi: e.target.value } })
                  }
                />
              </div>
            </div>

            <div className="flex items-center gap-4 border-t border-border-subtle pt-4">
              <Button type="submit" disabled={saving || uploadingAvatar}>
                <Save className="h-4 w-4" />
                <span>{saving ? 'Saving...' : t.common.save}</span>
              </Button>
              {notice && <span className="font-mono text-xs text-fg-secondary">{notice.message}</span>}
            </div>
          </Card>
        </form>
      )}
    </AdminShell>
  );
}
