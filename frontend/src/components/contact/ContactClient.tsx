'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertCircle,
  CheckCircle2,
  Mail,
  Paperclip,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { apiClient } from '@/lib/api/client';
import { SITE_URL, UPLOAD_CONSTRAINTS } from '@/lib/api/config';
import { useI18n } from '@/lib/i18n/context';
import type { InquiryType, ServiceItem } from '@/types/domain';
import { cn } from '@/lib/cn';
import { RevealSection } from '@/components/motion/RevealSection';
import { Button, Input, Select, Textarea } from '@/components/ui/Primitives';

function buildInquirySchema(locale: 'en' | 'vi') {
  const vi = locale === 'vi';
  return z.object({
    fullName: z
      .string()
      .trim()
      .min(2, vi ? 'Vui lòng nhập ít nhất 2 ký tự.' : 'Please enter at least 2 characters.')
      .max(120),
    email: z
      .string()
      .trim()
      .email(vi ? 'Vui lòng nhập địa chỉ email hợp lệ.' : 'Please enter a valid email address.'),
    phone: z.string().trim().max(30).optional().or(z.literal('')),
    serviceId: z.string().optional().or(z.literal('')),
    brief: z
      .string()
      .trim()
      .min(
        15,
        vi
          ? 'Vui lòng cung cấp ít nhất 15 ký tự mô tả nhu cầu.'
          : 'Please provide at least 15 characters of context.',
      )
      .max(4000),
    estimatedBudget: z.string().trim().max(120).optional().or(z.literal('')),
    desiredTimeline: z.string().trim().max(120).optional().or(z.literal('')),
    privacyAccepted: z.boolean().refine((val) => val === true, {
      message: vi
        ? 'Bạn cần xác nhận thông báo quyền riêng tư trước khi gửi.'
        : 'You must acknowledge the privacy notice before submitting.',
    }),
    honeypot: z.string().optional(),
    expectedDeadline: z.string().optional(),
  });
}

type InquiryFormValues = z.infer<ReturnType<typeof buildInquirySchema>>;

export function ContactClient({
  contactEmail,
  domain,
}: {
  contactEmail?: string | null;
  domain?: string | null;
}) {
  const searchParams = useSearchParams();
  const initialServiceId = searchParams.get('service') ?? '';
  const { locale, t, localize } = useI18n();
  const displayEmail = contactEmail || 'contact@tranngocminh.com';
  const displayDomain = domain || new URL(SITE_URL).hostname;
  const inquirySchema = useMemo(() => buildInquirySchema(locale), [locale]);

  const [services, setServices] = useState<ServiceItem[]>([]);
  const [inquiryType, setInquiryType] = useState<InquiryType>('project_brief');
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submission = useRef<{ body: string; files: File[]; key: string } | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<InquiryFormValues>({
    resolver: zodResolver(inquirySchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      serviceId: initialServiceId,
      brief: '',
      estimatedBudget: '',
      desiredTimeline: '',
      privacyAccepted: false,
      honeypot: '',
    },
  });

  useEffect(() => {
    void apiClient.getServices(locale).then(setServices).catch(() => {});
  }, [locale]);

  useEffect(() => {
    if (initialServiceId && services.some((s) => s.id === initialServiceId)) {
      setValue('serviceId', initialServiceId);
      setInquiryType('project_brief');
    }
  }, [initialServiceId, services, setValue]);

  const handleFileSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const selected = Array.from(e.target.files ?? []);
    if (selected.length === 0) return;

    const combined = [...files, ...selected];
    if (combined.length > UPLOAD_CONSTRAINTS.maxFiles) {
      setFileError(
        locale === 'vi'
          ? `Chỉ được đính kèm tối đa ${UPLOAD_CONSTRAINTS.maxFiles} tệp.`
          : `Maximum ${UPLOAD_CONSTRAINTS.maxFiles} files allowed.`,
      );
      return;
    }

    for (const file of selected) {
      if (file.size > UPLOAD_CONSTRAINTS.maxFileSizeBytes) {
        setFileError(
          locale === 'vi'
            ? `"${file.name}" vượt quá giới hạn 10 MB.`
            : `"${file.name}" exceeds the 10 MB limit.`,
        );
        return;
      }
      if (
        !(UPLOAD_CONSTRAINTS.allowedMimeTypes as readonly string[]).includes(file.type)
      ) {
        setFileError(
          locale === 'vi'
            ? `"${file.name}" không đúng định dạng. Chỉ hỗ trợ: PDF, PNG, JPEG.`
            : `"${file.name}" has an unsupported format. Allowed: PDF, PNG, JPEG.`,
        );
        return;
      }
    }

    setFiles(combined);
    e.target.value = '';
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (values: InquiryFormValues) => {
    setSubmitError(null);
    setUploadProgress(0);
    try {
      if (inquiryType === 'project_brief' && !values.serviceId) {
        setSubmitError(locale === 'vi' ? 'Vui lòng chọn một dịch vụ.' : 'Please select a service.');
        return;
      }
      const activeFiles = inquiryType === 'project_brief' ? files : [];
      const body = JSON.stringify([inquiryType, values]);
      if (submission.current?.body !== body || submission.current?.files !== activeFiles) {
        submission.current = { body, files: activeFiles, key: crypto.randomUUID() };
      }
      const result = await apiClient.createInquiry(
        {
          fullName: values.fullName,
          email: values.email,
          phone: values.phone || undefined,
          serviceId: inquiryType === 'project_brief' ? values.serviceId || undefined : undefined,
          type: inquiryType,
          brief: values.brief,
          estimatedBudget:
            inquiryType === 'project_brief' ? values.estimatedBudget || undefined : undefined,
          desiredTimeline:
            inquiryType === 'project_brief' ? values.desiredTimeline || undefined : undefined,
          expectedDeadline: inquiryType === "project_brief" ? values.expectedDeadline || undefined : undefined,
          privacyAccepted: values.privacyAccepted,
          honeypot: values.honeypot,
          files: activeFiles,
        },
        (percent) => setUploadProgress(percent),
        submission.current.key,
      );
      submission.current = null;
      setSubmittedId(result.inquiryId);
      reset();
      setFiles([]);
      setUploadProgress(0);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : t.common.errorFallback);
    }
  };

  return (
    <div className="container-editorial section-padding">
      <div className="mb-14 border-b border-border-subtle pb-10">
        <p className="mono-label">{t.contact.eyebrow}</p>
        <h1 className="mt-3 max-w-3xl font-display text-display-lg font-semibold text-fg-primary">
          {t.contact.heading}
        </h1>
        <p className="mt-4 max-w-2xl text-base text-fg-secondary">{t.contact.subheading}</p>
      </div>

      <RevealSection variant="stagger" className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        {/* Direct Channels */}
        <aside data-reveal-item className="space-y-6 lg:col-span-4">
          <div className="rounded-md border border-border-subtle bg-bg-secondary p-6">
            <h2 className="mono-label mb-4">{t.contact.directChannels}</h2>
            <div className="space-y-3 text-sm">
              <a
                href={`mailto:${displayEmail}`}
                className="flex items-center gap-2.5 font-medium text-fg-primary hover:underline"
              >
                <Mail className="h-4 w-4 shrink-0 text-fg-muted" />
                <span className="break-all">{displayEmail}</span>
              </a>
              <p className="font-mono text-xs text-fg-muted">{displayDomain}</p>
            </div>
            <p className="mt-5 border-t border-border-subtle pt-4 text-xs leading-relaxed text-fg-secondary">
              {t.contact.responseNote}
            </p>
          </div>

          <div className="rounded-md border border-border-subtle bg-surface-card p-6">
            <div className="flex items-center gap-2 text-fg-primary">
              <ShieldCheck className="h-4 w-4" />
              <h2 className="mono-label">{t.footer.legal}</h2>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-fg-secondary">
              {t.footer.privacySummary}
            </p>
          </div>
        </aside>

        {/* Inquiry Form */}
        <div data-reveal-item className="lg:col-span-8">
          <div className="rounded-md border border-border-subtle bg-surface-card p-5 sm:p-7 md:p-9">
            {submittedId ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-fg-primary" />
                <h2 className="mt-4 font-display text-2xl font-semibold text-fg-primary">
                  {t.contact.successTitle}
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-fg-secondary">
                  {t.contact.successBody}
                </p>
                <p className="mt-3 font-mono text-xs text-fg-muted">Reference: {submittedId}</p>
                <Button
                  variant="secondary"
                  onClick={() => setSubmittedId(null)}
                  className="mt-7"
                >
                  {t.contact.sendAnother}
                </Button>
              </div>
            ) : (
              <>
                <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle pb-5">
                  <h2 className="font-display text-xl font-semibold text-fg-primary">
                    {t.contact.formTitle}
                  </h2>
                  <div
                    role="tablist"
                    aria-label="Inquiry mode"
                    className="inline-flex rounded-sm border border-border-default p-0.5"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={inquiryType === 'project_brief'}
                      onClick={() => setInquiryType('project_brief')}
                      className={cn(
                        'rounded-xs px-3 py-1.5 font-mono text-xs transition-colors',
                        inquiryType === 'project_brief'
                          ? 'bg-bg-inverse text-fg-inverse'
                          : 'text-fg-secondary hover:text-fg-primary',
                      )}
                    >
                      {t.contact.tabs.projectBrief}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={inquiryType === 'general'}
                      onClick={() => setInquiryType('general')}
                      className={cn(
                        'rounded-xs px-3 py-1.5 font-mono text-xs transition-colors',
                        inquiryType === 'general'
                          ? 'bg-bg-inverse text-fg-inverse'
                          : 'text-fg-secondary hover:text-fg-primary',
                      )}
                    >
                      {t.contact.tabs.general}
                    </button>
                  </div>
                </div>

                {submitError && (
                  <div
                    role="alert"
                    className="mb-6 flex items-start gap-3 rounded-sm border border-border-strong bg-bg-secondary p-4 text-sm text-fg-primary"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
                  {/* Anti-spam honeypot field */}
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="website-field">Website</label>
                    <input
                      id="website-field"
                      tabIndex={-1}
                      autoComplete="off"
                      {...register('honeypot')}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="fullName" className="mb-1.5 block text-xs font-medium text-fg-primary">
                        {t.contact.fields.fullName} *
                      </label>
                      <Input
                        id="fullName"
                        placeholder={t.contact.fields.fullNamePlaceholder}
                        hasError={Boolean(errors.fullName)}
                        {...register('fullName')}
                      />
                      {errors.fullName && (
                        <p className="mt-1 text-xs text-fg-primary">{errors.fullName.message}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-fg-primary">
                        {t.contact.fields.email} *
                      </label>
                      <Input
                        id="email"
                        type="email"
                        placeholder={t.contact.fields.emailPlaceholder}
                        hasError={Boolean(errors.email)}
                        {...register('email')}
                      />
                      {errors.email && (
                        <p className="mt-1 text-xs text-fg-primary">{errors.email.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="phone" className="mb-1.5 block text-xs font-medium text-fg-primary">
                        {t.contact.fields.phone}
                      </label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder={t.contact.fields.phonePlaceholder}
                        {...register('phone')}
                      />
                    </div>

                    {inquiryType === 'project_brief' && (
                      <div>
                        <label htmlFor="serviceId" className="mb-1.5 block text-xs font-medium text-fg-primary">
                          {t.contact.fields.service}
                        </label>
                        <Select id="serviceId" {...register('serviceId')}>
                          <option value="">{t.contact.fields.servicePlaceholder}</option>
                          {services.map((s) => (
                            <option key={s.id} value={s.id}>
                              {localize(s.title)}
                            </option>
                          ))}
                        </Select>
                      </div>
                    )}
                  </div>

                  {inquiryType === 'project_brief' && (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label htmlFor="estimatedBudget" className="mb-1.5 block text-xs font-medium text-fg-primary">
                          {t.contact.fields.budget}
                        </label>
                        <Input
                          id="estimatedBudget"
                          placeholder={t.contact.fields.budgetPlaceholder}
                          {...register('estimatedBudget')}
                        />
                        <p className="mt-1 text-[11px] text-fg-muted">
                          {t.contact.fields.budgetNote}
                        </p>
                      </div>
                      <div>
                        <label htmlFor="desiredTimeline" className="mb-1.5 block text-xs font-medium text-fg-primary">
                          {t.contact.fields.timeline}
                        </label>
                        <Input
                          id="desiredTimeline"
                          placeholder={t.contact.fields.timelinePlaceholder}
                          {...register('desiredTimeline')}
                        />
                        <label htmlFor="expectedDeadline" className="mt-3 mb-1.5 block text-xs font-medium text-fg-primary">
                          {locale === 'vi' ? 'Hạn dự kiến' : 'Expected deadline'}
                        </label>
                        <Input id="expectedDeadline" type="date" {...register('expectedDeadline')} />
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="brief" className="mb-1.5 block text-xs font-medium text-fg-primary">
                      {t.contact.fields.brief} *
                    </label>
                    <Textarea
                      id="brief"
                      rows={5}
                      placeholder={t.contact.fields.briefPlaceholder}
                      hasError={Boolean(errors.brief)}
                      {...register('brief')}
                    />
                    {errors.brief && (
                      <p className="mt-1 text-xs text-fg-primary">{errors.brief.message}</p>
                    )}
                  </div>

                  {/* File Attachments */}
                  {inquiryType === 'project_brief' && (
                    <div>
                      <label htmlFor="attachments" className="mb-1.5 block text-xs font-medium text-fg-primary">
                        {t.contact.fields.attachments}
                      </label>
                      <label
                        htmlFor="attachments"
                        className="flex cursor-pointer items-center justify-between rounded-sm border border-dashed border-border-default bg-bg-secondary px-4 py-3.5 text-xs text-fg-secondary transition-colors hover:border-border-strong"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Paperclip className="h-4 w-4" />
                          <span>{t.contact.fields.attachmentsHint}</span>
                        </span>
                      </label>
                      <input
                        id="attachments"
                        type="file"
                        multiple
                        accept=".pdf,.png,.jpg,.jpeg"
                        onChange={handleFileSelection}
                        className="sr-only"
                      />
                      {fileError && <p className="mt-1.5 text-xs text-fg-primary">{fileError}</p>}
                      {files.length > 0 && (
                        <ul className="mt-3 space-y-2">
                          {files.map((file, idx) => (
                            <li
                              key={`${file.name}-${idx}`}
                              className="flex items-center justify-between rounded-sm border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                            >
                              <span className="truncate font-mono text-fg-primary">
                                {file.name} ({(file.size / 1024).toFixed(0)} KB)
                              </span>
                              <button
                                type="button"
                                onClick={() => removeFile(idx)}
                                aria-label={`Remove ${file.name}`}
                                className="ml-2 text-fg-muted hover:text-fg-primary"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {/* Privacy Consent */}
                  <div className="pt-1">
                    <label className="flex items-start gap-3 text-xs leading-relaxed text-fg-secondary">
                      <input
                        type="checkbox"
                        className="mt-0.5 h-4 w-4 rounded-xs border-border-default accent-bg-inverse"
                        {...register('privacyAccepted')}
                      />
                      <span>{t.contact.fields.privacyConsent}</span>
                    </label>
                    {errors.privacyAccepted && (
                      <p className="mt-1 text-xs text-fg-primary">
                        {errors.privacyAccepted.message}
                      </p>
                    )}
                  </div>

                  {/* Upload Progress Bar */}
                  {isSubmitting && uploadProgress > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between font-mono text-[11px] text-fg-muted">
                        <span>{t.contact.uploading}</span>
                        <span>{uploadProgress}%</span>
                      </div>
                      <div className="h-1 w-full overflow-hidden bg-bg-tertiary">
                        <div
                          className="h-full bg-fg-primary transition-all duration-150"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="pt-2">
                    <Button type="submit" size="lg" disabled={isSubmitting}>
                      <Send className="h-4 w-4" />
                      <span>{isSubmitting ? t.contact.submitting : t.contact.submit}</span>
                    </Button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </RevealSection>
    </div>
  );
}
