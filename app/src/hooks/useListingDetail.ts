import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Share } from 'react-native';
import type { ReportReasonKey } from '../i18n';
import { t } from '../i18n';
import { blockUser, filterBlockedResponses, getBlockedUidSet } from '../lib/blocks';
import { scrubContactLeaks } from '../lib/contactPrivacy';
import {
  buildRespondMessage,
  listingDetailInvalidateKeys,
} from './listingDetailHelpers';
import { toAppError } from '../lib/errors';
import { isFavoriteListing, toggleFavoriteListing } from '../lib/favorites';
import { markListingResponsesSeen } from '../lib/lastSeenResponses';
import { buildListingShareMessage } from '../lib/listingLink';
import {
  favoriteKeys,
  listingKeys,
  outboxKeys,
  responseKeys,
} from '../lib/queryClient';
import { reportSilent } from '../lib/reportError';
import { notifyThreadEvent } from '../lib/threadNotify';
import {
  acceptResponseByOwner,
  completeListing,
  getListingById,
  listResponses,
  respondToListing,
  withdrawListing,
} from '../repository/listingsRepo';
import {
  countPendingOutbox,
  startMahalleRealtime,
  syncMahalle,
} from '../repository/syncRepo';
import { createReport, type ReportTargetType } from '../services/reportsApi';
import { useSessionProfile } from '../store/sessionStore';
import { useUiToastStore } from '../store/uiToastStore';
import type { Listing, ListingResponse } from '../types';

export type ListingConfirm =
  | { kind: 'withdraw' }
  | { kind: 'accept'; response: ListingResponse }
  | { kind: 'block' }
  | null;

export type ReportTarget = {
  type: ReportTargetType;
  id: string;
  label: string;
};

export function useListingDetail(listingId: string | undefined) {
  const id = listingId?.trim() || undefined;
  const { uid, displayName, mahalleId } = useSessionProfile();
  const qc = useQueryClient();
  const toast = useUiToastStore((s) => s.show);

  const [message, setMessage] = useState('');
  const [moreOpen, setMoreOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportReasonKey, setReportReasonKey] = useState<ReportReasonKey | null>(null);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const [tipDismissed, setTipDismissed] = useState(false);
  const [confirm, setConfirm] = useState<ListingConfirm>(null);

  const invalidateDetail = useCallback(() => {
    if (!id) return;
    for (const queryKey of listingDetailInvalidateKeys(id)) {
      void qc.invalidateQueries({ queryKey });
    }
  }, [id, qc]);

  const listingQuery = useQuery({
    queryKey: listingKeys.detail(id ?? ''),
    enabled: !!id,
    networkMode: 'offlineFirst',
    queryFn: async (): Promise<Listing | null> => {
      if (mahalleId) {
        try {
          await syncMahalle(mahalleId);
        } catch (e) {
          reportSilent(e, { where: 'useListingDetail.syncMahalle' });
        }
      }
      return getListingById(id!);
    },
  });

  const responsesQuery = useQuery({
    queryKey: responseKeys.list(id ?? ''),
    enabled: !!id && listingQuery.data !== undefined,
    networkMode: 'offlineFirst',
    queryFn: async () => {
      const [raw, blocked] = await Promise.all([
        listResponses(id!),
        getBlockedUidSet(),
      ]);
      return filterBlockedResponses(raw, blocked);
    },
    select: (rows) =>
      rows.map((r) => ({
        ...r,
        message: scrubContactLeaks(r.message),
      })),
  });

  const pendingQuery = useQuery({
    queryKey: outboxKeys.pendingCount,
    networkMode: 'offlineFirst',
    queryFn: countPendingOutbox,
  });

  const favoriteQuery = useQuery({
    queryKey: favoriteKeys.listing(id ?? ''),
    enabled: !!id && !!listingQuery.data,
    networkMode: 'offlineFirst',
    queryFn: () => isFavoriteListing(id!),
  });

  useFocusEffect(
    useCallback(() => {
      invalidateDetail();
    }, [invalidateDetail]),
  );

  useEffect(() => {
    if (!mahalleId || !id) return;
    return startMahalleRealtime(mahalleId, invalidateDetail);
  }, [mahalleId, id, invalidateDetail]);

  const listing = listingQuery.data ?? null;
  const responses = responsesQuery.data;
  const pendingOps = pendingQuery.data ?? 0;
  const favorited = favoriteQuery.data ?? false;

  const helper = useMemo(
    () => responses?.find((r) => r.kind === 'accept'),
    [responses],
  );

  // Sahip ilanı açınca yanıtları görüldü say (rozet sıfırlanır).
  useEffect(() => {
    if (!id || !listing || !uid || listing.authorId !== uid) return;
    if (!responses) return;
    const latest = responses.reduce(
      (max, r) => Math.max(max, Number(r.createdAt) || 0),
      Date.now(),
    );
    void markListingResponsesSeen(id, latest);
  }, [id, listing, uid, responses]);

  const respondMutation = useMutation({
    mutationFn: async (kind: 'reply' | 'offer_help') => {
      if (!listing || !uid) throw new Error('missing context');
      const { body, scrubbed } = buildRespondMessage(kind, message);
      if (scrubbed) {
        toast(t('listingDetail.toastPhoneScrubbed'));
      }
      return respondToListing({
        listingId: listing.id,
        from: { id: uid, displayName },
        message: body,
        kind: 'reply',
      });
    },
    onSuccess: (result) => {
      setMessage('');
      if (result.queued) {
        toast(t('listingDetail.toastRespondQueued'));
      } else {
        toast(t('listingDetail.toastRespondSent'));
        void notifyThreadEvent('reply');
      }
      invalidateDetail();
    },
    onError: (e) => {
      const err = toAppError(e);
      reportSilent(err, { where: 'useListingDetail.respond' });
      toast(err.message || t('listingDetail.errorRespond'));
    },
  });

  const acceptMutation = useMutation({
    mutationFn: async (responseId: string) => {
      if (!listing || !uid) throw new Error('missing context');
      return acceptResponseByOwner({
        listingId: listing.id,
        responseId,
        ownerId: uid,
      });
    },
    onSuccess: (result) => {
      toast(
        result?.queued
          ? t('listingDetail.toastAcceptQueued')
          : t('listingDetail.toastAccept'),
      );
      if (!result?.queued) void notifyThreadEvent('accept');
      setConfirm(null);
      invalidateDetail();
    },
    onError: (e) => {
      const err = toAppError(e);
      reportSilent(err, { where: 'useListingDetail.accept' });
      toast(err.message || t('listingDetail.errorAccept'));
    },
  });

  const withdrawMutation = useMutation({
    mutationFn: async () => {
      if (!listing || !uid) throw new Error('missing context');
      await withdrawListing(listing.id, uid);
    },
    onSuccess: () => {
      setConfirm(null);
      router.replace('/(tabs)/ilanlarim' as Href);
    },
    onError: (e) => {
      const err = toAppError(e);
      reportSilent(err, { where: 'useListingDetail.withdraw' });
      toast(err.message || t('listingDetail.errorWithdraw'));
    },
  });

  const completeMutation = useMutation({
    mutationFn: async () => {
      if (!listing || !uid) throw new Error('missing context');
      await completeListing(listing.id, uid);
    },
    onSuccess: () => {
      toast(t('listingDetail.toastComplete'));
      invalidateDetail();
    },
    onError: (e) => {
      const err = toAppError(e);
      reportSilent(err, { where: 'useListingDetail.complete' });
      toast(err.message || t('listingDetail.errorComplete'));
    },
  });

  const reportMutation = useMutation({
    mutationFn: async () => {
      if (!reportTarget) throw new Error('missing target');
      const reason =
        reportReasonKey === 'other' || !reportReasonKey
          ? reportReason.trim()
          : t(`listingDetail.reportReasons.${reportReasonKey}`) +
            (reportReason.trim() ? `: ${reportReason.trim()}` : '');
      if (!reason) {
        throw new Error(t('listingDetail.toastReportNeedReason'));
      }
      await createReport({
        targetType: reportTarget.type,
        targetId: reportTarget.id,
        reason,
      });
    },
    onSuccess: () => {
      setReportOpen(false);
      setReportTarget(null);
      setReportReason('');
      setReportReasonKey(null);
      toast(t('listingDetail.toastReportThanks'));
    },
    onError: (e) => {
      const err = toAppError(e);
      if (err.message === t('listingDetail.toastReportNeedReason')) {
        toast(err.message);
        return;
      }
      reportSilent(err, { where: 'useListingDetail.report' });
      toast(err.message || t('listingDetail.errorReport'));
    },
  });

  const blockMutation = useMutation({
    mutationFn: async () => {
      if (!listing || listing.authorId === uid) throw new Error('invalid block');
      await blockUser(listing.authorId);
    },
    onSuccess: () => {
      setConfirm(null);
      router.back();
    },
    onError: (e) => {
      const err = toAppError(e);
      reportSilent(err, { where: 'useListingDetail.block' });
      toast(err.message || t('listingDetail.errorBlock'));
    },
  });

  const favoriteMutation = useMutation({
    mutationFn: async () => {
      if (!listing) throw new Error('missing listing');
      return toggleFavoriteListing(listing.id);
    },
    onSuccess: (added) => {
      toast(added ? t('listingDetail.toastFavoriteAdded') : t('listingDetail.toastFavoriteRemoved'));
      if (id) void qc.invalidateQueries({ queryKey: favoriteKeys.listing(id) });
    },
    onError: (e) => {
      reportSilent(e, { where: 'useListingDetail.favorite' });
    },
  });

  const busy =
    respondMutation.isPending ||
    acceptMutation.isPending ||
    withdrawMutation.isPending ||
    completeMutation.isPending ||
    reportMutation.isPending ||
    blockMutation.isPending ||
    favoriteMutation.isPending;

  const onShare = useCallback(async () => {
    if (!listing) return;
    try {
      await Share.share({
        message: buildListingShareMessage(listing),
        title: listing.title,
      });
    } catch (e) {
      reportSilent(e, { where: 'useListingDetail.share', extra: { cancelled: true } });
    }
  }, [listing]);

  const openReport = useCallback((type: ReportTargetType, targetId: string, label: string) => {
    setMoreOpen(false);
    setReportTarget({ type, id: targetId, label });
    setReportReason('');
    setReportReasonKey(null);
    setReportOpen(true);
  }, []);

  const runConfirm = useCallback(() => {
    if (!confirm) return;
    if (confirm.kind === 'withdraw') withdrawMutation.mutate();
    else if (confirm.kind === 'accept') acceptMutation.mutate(confirm.response.id);
    else if (confirm.kind === 'block') blockMutation.mutate();
  }, [acceptMutation, blockMutation, confirm, withdrawMutation]);

  const isLoading = !!id && listingQuery.isPending;

  return {
    id,
    uid,
    listing,
    responses: responses ?? [],
    helper,
    pendingOps,
    favorited,
    isLoading,
    busy,
    message,
    setMessage,
    moreOpen,
    setMoreOpen,
    reportOpen,
    setReportOpen,
    reportReason,
    setReportReason,
    reportReasonKey,
    setReportReasonKey,
    reportTarget,
    tipDismissed,
    setTipDismissed,
    confirm,
    setConfirm,
    onShare,
    openReport,
    runConfirm,
    onRespond: respondMutation.mutate,
    onComplete: () => completeMutation.mutate(),
    onToggleFavorite: () => favoriteMutation.mutate(),
    submitReport: () => reportMutation.mutate(),
  };
}