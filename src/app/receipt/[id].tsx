import * as Sharing from 'expo-sharing';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Surface, useThemeColor } from 'heroui-native';
import { useState } from 'react';
import { Modal, Platform, ScrollView, Share, Text, View } from 'react-native';
import { Presets } from 'react-native-pulsar';

import { Icon } from '@/components/icon';
import { Image } from '@/components/image';
import { Pressable } from '@/components/pressable';
import { BrandLogo } from '@/features/receipts/components/brand-logo';
import { PdfCard } from '@/features/receipts/components/pdf-card';
import { PdfViewer } from '@/features/receipts/components/pdf-viewer';
import { ReceiptSlip } from '@/features/receipts/components/receipt-slip';
import { ReturnedStamp } from '@/features/receipts/components/returned-stamp';
import { useUrgencyColors } from '@/features/receipts/hooks/use-urgency-color';
import { useReceiptsStore } from '@/features/receipts/store/receipts-store';
import type { Receipt } from '@/features/receipts/types/receipt';
import {
  daysUntil,
  formatDate,
  formatDaysLeft,
  formatMoney,
  formatWarrantyLeft,
  isReturnOpen,
  returnUrgency,
} from '@/features/receipts/utils/dates';
import { sharePdf } from '@/features/receipts/utils/documents';
import { confirmDelete } from '@/lib/confirm';

function summaryText(r: Receipt): string {
  const lines = [
    `Proof of purchase — ${r.merchantName}`,
    r.itemSummary ? `Item: ${r.itemSummary}` : null,
    `Purchased: ${formatDate(r.purchaseDate)}`,
    `Total paid: ${formatMoney(r.totalAmount, r.currency)}`,
    r.returnDeadline ? `Return deadline: ${formatDate(r.returnDeadline)}` : 'Return: not returnable',
    r.warrantyExpiration ? `Warranty until: ${formatDate(r.warrantyExpiration)} (${r.warrantyMonths} months)` : null,
    r.notes ? `Notes: ${r.notes}` : null,
    '',
    'Shared from ProofVault',
  ];
  return lines.filter((l) => l !== null).join('\n');
}

async function shareProof(r: Receipt) {
  const message = summaryText(r);
  const fileUri = r.imageUri ?? r.pdfUri ?? null;
  if (fileUri && Platform.OS === 'ios') {
    await Share.share({ message, url: fileUri });
    return;
  }
  if (r.imageUri && (await Sharing.isAvailableAsync())) {
    await Sharing.shareAsync(r.imageUri, { dialogTitle: `${r.merchantName} receipt`, mimeType: 'image/jpeg' });
    return;
  }
  if (r.pdfUri) {
    await sharePdf(r.pdfUri, r.pdfName ?? `${r.merchantName} receipt.pdf`);
    return;
  }
  await Share.share({ message });
}

function MetaRow({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <View className="min-h-11 flex-row items-center justify-between gap-4 py-2.5">
      <Text className="text-sm text-muted">{label}</Text>
      <Text
        className="flex-shrink text-right font-mono text-sm font-semibold text-foreground"
        style={[{ fontVariant: ['tabular-nums'] }, tone ? { color: tone } : null]}>
        {value}
      </Text>
    </View>
  );
}

function ActionButton({
  label,
  sf,
  ion,
  onPress,
  color,
}: {
  label: string;
  sf: Parameters<typeof Icon>[0]['sf'];
  ion: Parameters<typeof Icon>[0]['ion'];
  onPress: () => void;
  color: string;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" className="flex-1">
      <View className="min-h-14 items-center justify-center gap-1 rounded-2xl border border-border bg-surface py-3">
        <Icon sf={sf} ion={ion} size={20} color={color} />
        <Text className="text-xs font-semibold" style={{ color }}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

export default function ReceiptDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const receipt = useReceiptsStore((s) => s.receipts.find((r) => r.id === id));
  const setStatus = useReceiptsStore((s) => s.setStatus);
  const removeReceipt = useReceiptsStore((s) => s.removeReceipt);
  const [zoom, setZoom] = useState(false);
  const [justStamped, setJustStamped] = useState(false);
  const [pdfOpen, setPdfOpen] = useState(false);
  const urgency = useUrgencyColors();
  const [foreground, danger, success, muted, accentFg] = useThemeColor([
    'foreground',
    'danger',
    'success',
    'muted',
    'accent-foreground',
  ]);

  if (!receipt) {
    return (
      <View className="flex-1 items-center justify-center gap-2 bg-background px-8">
        <Stack.Screen options={{ title: '' }} />
        <Text className="text-lg font-semibold text-foreground">Receipt not found</Text>
        <Text className="text-center text-sm text-muted">It may have been deleted.</Text>
      </View>
    );
  }

  const open = isReturnOpen(receipt);
  const days = receipt.returnDeadline ? daysUntil(receipt.returnDeadline) : 0;
  const returnTone = open ? urgency[returnUrgency(days)] : undefined;
  const stampLabel = receipt.status === 'RETURNED' ? 'RETURNED' : receipt.status === 'ARCHIVED' ? 'ARCHIVED' : null;

  let returnValue = 'Not returnable';
  if (receipt.returnDeadline) {
    returnValue = receipt.status === 'RETURNED'
      ? `Returned · was due ${formatDate(receipt.returnDeadline)}`
      : open && receipt.status === 'ACTIVE'
      ? `${formatDate(receipt.returnDeadline)} · ${formatDaysLeft(days)} left`
      : open
      ? formatDate(receipt.returnDeadline)
      : `Closed ${formatDate(receipt.returnDeadline)}`;
  }

  async function markReturned() {
    await setStatus(receipt!.id, 'RETURNED');
    setJustStamped(true);
    Presets.System.notificationSuccess();
  }

  const pdfName = receipt.pdfName ?? `${receipt.merchantName} receipt.pdf`;

  function openPdf() {
    if (!receipt?.pdfUri) return;
    // iOS reads PDFs in-app; Android hands the file to the phone's PDF viewer.
    if (Platform.OS === 'ios') setPdfOpen(true);
    else void sharePdf(receipt.pdfUri, pdfName);
  }

  return (
    <View className="flex-1 bg-background">
      <Stack.Screen options={{ title: receipt.merchantName }} />
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pt-4 pb-safe-offset-28 gap-5"
        showsVerticalScrollIndicator={false}>
        <View className="flex-row items-center gap-3">
          <BrandLogo merchant={receipt.merchantName} size={52} />
          <View className="flex-1 gap-0.5">
            <Text className="text-lg font-bold text-foreground" numberOfLines={1}>
              {receipt.merchantName}
            </Text>
            <Text className="text-sm text-muted" numberOfLines={1}>
              Bought {formatDate(receipt.purchaseDate)}
            </Text>
          </View>
        </View>

        <View className="overflow-hidden rounded-2xl bg-surface-secondary py-6">
          {receipt.imageUri ? (
            <Pressable onPress={() => setZoom(true)} accessibilityLabel="Open receipt photo full screen">
              <Image source={{ uri: receipt.imageUri }} className="h-96 w-full" contentFit="contain" />
              <View className="absolute bottom-0 right-3 flex-row items-center gap-1 rounded-full bg-background/80 px-3 py-1.5">
                <Icon sf="arrow.up.left.and.arrow.down.right" ion="expand" size={12} color={foreground} />
                <Text className="text-xs font-semibold text-foreground">Tap to zoom</Text>
              </View>
            </Pressable>
          ) : (
            <ReceiptSlip receipt={receipt} />
          )}
          {stampLabel ? (
            <ReturnedStamp key={stampLabel} label={stampLabel} color={stampLabel === 'RETURNED' ? success : muted} animate={justStamped} />
          ) : null}
        </View>

        <View className="gap-1">
          <Text className="text-2xl font-bold text-foreground">{receipt.itemSummary || 'Purchase'}</Text>
          <Text className="font-mono text-3xl font-bold text-foreground" style={{ fontVariant: ['tabular-nums'] }}>
            {formatMoney(receipt.totalAmount, receipt.currency)}
          </Text>
        </View>

        {receipt.pdfUri ? (
          <PdfCard uri={receipt.pdfUri} name={pdfName} onOpen={openPdf} onShare={() => void sharePdf(receipt.pdfUri!, pdfName)} />
        ) : null}

        <Surface className="rounded-2xl border border-border px-4 py-1">
          <MetaRow label="Purchased" value={formatDate(receipt.purchaseDate)} />
          <View className="h-px bg-border" />
          <MetaRow label="Return deadline" value={returnValue} tone={receipt.status === 'ACTIVE' ? returnTone : undefined} />
          <View className="h-px bg-border" />
          <MetaRow
            label="Warranty"
            value={
              receipt.warrantyExpiration
                ? `${formatDate(receipt.warrantyExpiration)} · ${formatWarrantyLeft(receipt.warrantyExpiration)}`
                : 'None'
            }
          />
          <View className="h-px bg-border" />
          <MetaRow label="Total" value={formatMoney(receipt.totalAmount, receipt.currency)} />
          {receipt.notes ? (
            <>
              <View className="h-px bg-border" />
              <View className="gap-1 py-3">
                <Text className="text-sm text-muted">Notes</Text>
                <Text className="text-sm text-foreground">{receipt.notes}</Text>
              </View>
            </>
          ) : null}
        </Surface>

        <View className="flex-row gap-3">
          <ActionButton
            label="Edit"
            sf="pencil"
            ion="create-outline"
            color={foreground}
            onPress={() => router.push({ pathname: '/receipt/edit', params: { id: receipt.id } })}
          />
          {receipt.status === 'ACTIVE' ? (
            <ActionButton
              label="Archive"
              sf="archivebox"
              ion="archive-outline"
              color={foreground}
              onPress={() => {
                setJustStamped(true);
                void setStatus(receipt.id, 'ARCHIVED');
              }}
            />
          ) : null}
          <ActionButton
            label="Delete"
            sf="trash"
            ion="trash-outline"
            color={danger}
            onPress={() =>
              confirmDelete({
                title: `Delete ${receipt.merchantName} receipt?`,
                message: 'The photo and its reminders are removed from this phone.',
                onConfirm: () => {
                  router.back();
                  void removeReceipt(receipt.id);
                },
              })
            }
          />
        </View>
      </ScrollView>

      <View className="absolute inset-x-0 bottom-0 flex-row gap-3 border-t border-border bg-background px-5 pt-3 pb-safe-offset-3">
        {receipt.status === 'ACTIVE' ? (
          <Pressable onPress={markReturned} accessibilityRole="button" className="flex-[1.6]">
            <View className="min-h-14 flex-row items-center justify-center gap-2 rounded-2xl bg-accent px-3">
              <Icon sf="arrow.uturn.backward.circle.fill" ion="return-up-back" size={20} color={accentFg} />
              <Text className="text-base font-bold text-accent-foreground" numberOfLines={1}>
                Mark as Returned
              </Text>
            </View>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => {
              setJustStamped(false);
              void setStatus(receipt.id, 'ACTIVE');
            }}
            accessibilityRole="button"
            className="flex-[1.6]">
            <View className="min-h-14 flex-row items-center justify-center gap-2 rounded-2xl border border-border bg-surface px-3">
              <Icon sf="arrow.counterclockwise" ion="refresh" size={18} color={foreground} />
              <Text className="text-base font-bold text-foreground" numberOfLines={1}>
                Restore to active
              </Text>
            </View>
          </Pressable>
        )}
        <Pressable onPress={() => void shareProof(receipt)} accessibilityRole="button" className="flex-1">
          <View className="min-h-14 flex-row items-center justify-center gap-2 rounded-2xl border border-border bg-surface px-3">
            <Icon sf="square.and.arrow.up" ion="share-outline" size={18} color={foreground} />
            <Text className="text-base font-bold text-foreground" numberOfLines={1}>
              Share Proof
            </Text>
          </View>
        </Pressable>
      </View>

      <PdfViewer
        uri={pdfOpen ? (receipt.pdfUri ?? null) : null}
        name={pdfName}
        onClose={() => setPdfOpen(false)}
        onShare={() => void sharePdf(receipt.pdfUri!, pdfName)}
      />

      <Modal visible={zoom} animationType="fade" onRequestClose={() => setZoom(false)} supportedOrientations={['portrait']}>
        <View className="flex-1 bg-black">
          <ScrollView
            className="flex-1"
            contentContainerClassName="flex-1 items-center justify-center"
            maximumZoomScale={4}
            minimumZoomScale={1}
            centerContent>
            {receipt.imageUri ? <Image source={{ uri: receipt.imageUri }} className="h-full w-full" contentFit="contain" /> : null}
          </ScrollView>
          <Pressable onPress={() => setZoom(false)} accessibilityRole="button" accessibilityLabel="Close" className="absolute right-5 top-safe-offset-2">
            <View className="h-11 w-11 items-center justify-center rounded-full bg-white/20">
              <Icon sf="xmark" ion="close" size={18} color="#FFFFFF" />
            </View>
          </Pressable>
        </View>
      </Modal>
    </View>
  );
}
