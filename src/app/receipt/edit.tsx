import { router, useLocalSearchParams } from 'expo-router';
import { Surface, useThemeColor } from 'heroui-native';
import { useRef, useState } from 'react';
import { Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { KeyboardAwareScrollView, KeyboardToolbar } from 'react-native-keyboard-controller';
import { Presets } from 'react-native-pulsar';

import { Icon } from '@/components/icon';
import { Image } from '@/components/image';
import { Pressable } from '@/components/pressable';
import { BrandLogo } from '@/features/receipts/components/brand-logo';
import { PdfCard } from '@/features/receipts/components/pdf-card';
import { PdfViewer } from '@/features/receipts/components/pdf-viewer';
import { PillGroup } from '@/features/receipts/components/pill-group';
import { PurchaseDateField } from '@/features/receipts/components/purchase-date-field';
import { useReceiptsStore } from '@/features/receipts/store/receipts-store';
import type { Currency } from '@/features/receipts/types/receipt';
import { computeReturnDeadline, formatDate, startOfDay } from '@/features/receipts/utils/dates';
import { pickReceiptPdf, sharePdf, type PickedPdf } from '@/features/receipts/utils/documents';
import { pickReceiptPhoto, takeReceiptPhoto } from '@/features/receipts/utils/images';
import { cn } from '@/lib/cn';

const RETURN_OPTIONS = [
  { value: '14', label: '14d' },
  { value: '30', label: '30d' },
  { value: '60', label: '60d' },
  { value: 'none', label: 'None' },
  { value: 'custom', label: 'Custom' },
] as const;
type ReturnChoice = (typeof RETURN_OPTIONS)[number]['value'];

const WARRANTY_OPTIONS = [
  { value: 12, label: '12m' },
  { value: 24, label: '24m' },
  { value: 36, label: '36m' },
  { value: 60, label: '60m' },
  { value: 0, label: 'None' },
] as const;

/** One tap sets the usual return window and warranty for that kind of shop. */
const STORE_TYPES = [
  { value: 'fashion', label: 'Fashion', returnDays: '30', warranty: 24, example: 'Zara, H&M, Uniqlo…' },
  { value: 'electronics', label: 'Electronics', returnDays: '14', warranty: 24, example: 'MediaMarkt, Apple, Currys…' },
  { value: 'appliances', label: 'Appliances', returnDays: '30', warranty: 36, example: 'Bosch, Miele, Dyson…' },
  { value: 'furniture', label: 'Furniture', returnDays: '60', warranty: 24, example: 'IKEA, Maisons du Monde…' },
  { value: 'online', label: 'Online order', returnDays: '14', warranty: 24, example: 'Amazon, Zalando, bol.com…' },
] as const;
type StoreType = (typeof STORE_TYPES)[number]['value'];

/** Quick-fill stores: the name and that kind of shop's usual windows. */
const POPULAR_STORES: { name: string; type: StoreType }[] = [
  { name: 'Zara', type: 'fashion' },
  { name: 'IKEA', type: 'furniture' },
  { name: 'MediaMarkt', type: 'electronics' },
  { name: 'Amazon', type: 'online' },
  { name: 'Apple', type: 'electronics' },
  { name: 'Bosch', type: 'appliances' },
  { name: 'H&M', type: 'fashion' },
  { name: 'Coolblue', type: 'electronics' },
  { name: 'Bol.com', type: 'online' },
  { name: 'Zalando', type: 'online' },
  { name: 'Decathlon', type: 'fashion' },
  { name: 'Nike', type: 'fashion' },
];

/** A positive amount like 24.99 or 24,99; NaN otherwise. */
function parseAmount(text: string): number {
  const cleaned = text.trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$|^\.\d{1,2}$/.test(cleaned)) return NaN;
  return parseFloat(cleaned);
}

const CURRENCIES = [
  { value: 'EUR', label: '€ EUR' },
  { value: 'USD', label: '$ USD' },
  { value: 'GBP', label: '£ GBP' },
] as const;

function toChoice(days: number): ReturnChoice {
  if (days === 0) return 'none';
  if (days === 14 || days === 30 || days === 60) return String(days) as ReturnChoice;
  return 'custom';
}

function Field({ label, error, children }: { label: string; error?: string | null; children: React.ReactNode }) {
  return (
    <View className="gap-1.5">
      <Text className="px-1 text-sm font-medium text-muted">{label}</Text>
      {children}
      {error ? (
        <Text className="px-1 text-sm font-medium text-danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const INPUT = 'min-h-12 rounded-xl border border-border bg-surface px-4 py-3 text-base leading-none text-foreground';

export default function EditReceiptScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useReceiptsStore((s) => (id ? s.receipts.find((r) => r.id === id) : undefined));
  const defaultReturnDays = useReceiptsStore((s) => s.defaultReturnDays);
  const defaultWarrantyMonths = useReceiptsStore((s) => s.defaultWarrantyMonths);
  const saveReceipt = useReceiptsStore((s) => s.saveReceipt);
  const [foreground, muted, accentFg] = useThemeColor(['foreground', 'muted', 'accent-foreground']);

  const [imageUri, setImageUri] = useState<string | null>(existing?.imageUri ?? null);
  const [pdf, setPdf] = useState<PickedPdf | null>(
    existing?.pdfUri ? { uri: existing.pdfUri, name: existing.pdfName ?? `${existing.merchantName} receipt.pdf` } : null,
  );
  const [pdfOpen, setPdfOpen] = useState(false);
  const [storeType, setStoreType] = useState<StoreType | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const itemRef = useRef<TextInput>(null);
  const amountRef = useRef<TextInput>(null);
  const scrollRef = useRef<React.ComponentRef<typeof KeyboardAwareScrollView>>(null);
  const [merchant, setMerchant] = useState(existing?.merchantName ?? '');
  const [item, setItem] = useState(existing?.itemSummary ?? '');
  const [amount, setAmount] = useState(existing ? existing.totalAmount.toFixed(2) : '');
  const [currency, setCurrency] = useState<Currency>(existing?.currency ?? 'EUR');
  const [date, setDate] = useState(existing ? new Date(existing.purchaseDate) : new Date());
  const initialDays = existing?.returnDays ?? defaultReturnDays;
  const [returnChoice, setReturnChoice] = useState<ReturnChoice>(toChoice(initialDays));
  const [customDays, setCustomDays] = useState(toChoice(initialDays) === 'custom' ? String(initialDays) : '');
  const [warranty, setWarranty] = useState(existing?.warrantyMonths ?? defaultWarrantyMonths);
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [saving, setSaving] = useState(false);

  const returnDays =
    returnChoice === 'none' ? 0 : returnChoice === 'custom' ? Math.max(0, parseInt(customDays, 10) || 0) : Number(returnChoice);
  const deadlinePreview = computeReturnDeadline(startOfDay(date).toISOString(), returnDays);
  const parsedAmount = parseAmount(amount);

  const merchantError = !merchant.trim() ? 'Enter the store name, for example Zara or MediaMarkt.' : null;
  let amountError: string | null = null;
  if (!amount.trim()) amountError = 'Enter the total you paid.';
  else if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) amountError = 'Enter an amount above 0, like 24.99.';
  const storeExample = STORE_TYPES.find((t) => t.value === storeType)?.example ?? 'Zara, MediaMarkt, Apple…';

  function applyStoreType(type: StoreType) {
    const preset = STORE_TYPES.find((t) => t.value === type)!;
    setStoreType(type);
    setReturnChoice(preset.returnDays);
    setWarranty(preset.warranty);
  }

  function openPdf() {
    if (!pdf) return;
    if (Platform.OS === 'ios') setPdfOpen(true);
    else void sharePdf(pdf.uri, pdf.name);
  }

  async function onSave() {
    setSubmitted(true);
    if (merchantError || amountError) {
      Presets.System.notificationWarning();
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    setSaving(true);
    const savedId = await saveReceipt(
      {
        merchantName: merchant.trim(),
        itemSummary: item.trim(),
        purchaseDate: startOfDay(date).toISOString(),
        returnDays,
        warrantyMonths: warranty,
        totalAmount: parsedAmount,
        currency,
        imageUri,
        pdfUri: pdf?.uri ?? null,
        pdfName: pdf?.name ?? null,
        notes: notes.trim() || undefined,
        isDemo: existing?.isDemo,
      },
      existing?.id,
    );
    Presets.System.notificationSuccess();
    setSaving(false);
    if (existing) router.back();
    else router.replace({ pathname: '/receipt/[id]', params: { id: savedId } });
  }

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center justify-between border-b border-border px-3 pb-2 pt-3">
        <Pressable onPress={() => router.back()} accessibilityRole="button">
          <Text className="min-w-16 px-2 py-2 text-base text-foreground">Cancel</Text>
        </Pressable>
        <Text className="text-base font-semibold text-foreground">{existing ? 'Edit receipt' : 'New receipt'}</Text>
        <Pressable onPress={onSave} isDisabled={saving} accessibilityRole="button">
          <Text className="min-w-16 px-2 py-2 text-right text-base font-bold text-foreground">Save</Text>
        </Pressable>
      </View>

      <KeyboardAwareScrollView
        ref={scrollRef}
        className="flex-1"
        contentContainerClassName="px-5 pt-4 pb-safe-offset-6 gap-5"
        keyboardShouldPersistTaps="handled"
        bottomOffset={96}
        showsVerticalScrollIndicator={false}>
        {imageUri ? (
          <Surface className="flex-row items-center gap-4 rounded-2xl border border-border p-3">
            <Image source={{ uri: imageUri }} className="h-24 w-20 rounded-lg" contentFit="cover" />
            <View className="flex-1 gap-2">
              <Text className="text-base font-semibold text-foreground">Photo attached</Text>
              <View className="flex-row gap-4">
                <Pressable onPress={async () => setImageUri((await takeReceiptPhoto()) ?? imageUri)}>
                  <Text className="py-2 text-sm font-semibold text-foreground underline">Retake</Text>
                </Pressable>
                <Pressable onPress={() => setImageUri(null)}>
                  <Text className="py-2 text-sm font-semibold text-danger">Remove</Text>
                </Pressable>
              </View>
            </View>
          </Surface>
        ) : null}
        {pdf ? <PdfCard uri={pdf.uri} name={pdf.name} onOpen={openPdf} onRemove={() => setPdf(null)} /> : null}
        {!imageUri || !pdf ? (
          <View className="flex-row gap-3">
            {!imageUri ? (
              <>
                <Pressable
                  className="flex-1"
                  accessibilityRole="button"
                  onPress={async () => {
                    const uri = await takeReceiptPhoto();
                    if (uri) setImageUri(uri);
                  }}>
                  <View className="h-24 items-center justify-center gap-1.5 rounded-2xl bg-accent px-2">
                    <Icon sf="camera.fill" ion="camera" size={22} color={accentFg} />
                    <Text className="text-center text-sm font-semibold text-accent-foreground">Take Photo</Text>
                  </View>
                </Pressable>
                <Pressable
                  className="flex-1"
                  accessibilityRole="button"
                  onPress={async () => {
                    const uri = await pickReceiptPhoto();
                    if (uri) setImageUri(uri);
                  }}>
                  <View className="h-24 items-center justify-center gap-1.5 rounded-2xl border border-border bg-surface px-2">
                    <Icon sf="photo.on.rectangle" ion="images" size={22} color={foreground} />
                    <Text className="text-center text-sm font-semibold text-foreground">Choose from Library</Text>
                  </View>
                </Pressable>
              </>
            ) : null}
            {!pdf ? (
              <Pressable
                className="flex-1"
                accessibilityRole="button"
                onPress={async () => {
                  const picked = await pickReceiptPdf();
                  if (picked) setPdf(picked);
                }}>
                <View className="h-24 items-center justify-center gap-1.5 rounded-2xl border border-border bg-surface px-2">
                  <Icon sf="doc.badge.plus" ion="document-attach" size={22} color={foreground} />
                  <Text className="text-center text-sm font-semibold text-foreground">Upload PDF</Text>
                </View>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <Field label="Store type">
          <View className="gap-1.5">
            <PillGroup options={STORE_TYPES} value={storeType} onChange={applyStoreType} />
            <Text className="px-1 text-xs text-muted">Sets the usual return window and warranty. You can still change them below.</Text>
          </View>
        </Field>

        <Field label="Merchant" error={submitted ? merchantError : null}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            className="-mx-5"
            contentContainerClassName="gap-2 px-5 pb-1">
            {POPULAR_STORES.map((s) => {
              const selected = merchant.trim().toLowerCase() === s.name.toLowerCase();
              return (
                <Pressable
                  key={s.name}
                  onPress={() => {
                    setMerchant(s.name);
                    applyStoreType(s.type);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Fill in ${s.name}`}
                  accessibilityState={{ selected }}>
                  <View
                    className={cn(
                      'min-h-11 flex-row items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3.5',
                      selected ? 'border-accent bg-accent/10' : 'border-border bg-surface',
                    )}>
                    <BrandLogo merchant={s.name} size={28} />
                    <Text className="text-sm font-semibold text-foreground">{s.name}</Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
          <TextInput
            value={merchant}
            onChangeText={setMerchant}
            placeholder={storeExample}
            placeholderTextColorClassName="accent-muted"
            className={cn(INPUT, submitted && merchantError && 'border-danger')}
            autoCapitalize="words"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => itemRef.current?.focus()}
          />
        </Field>
        <Field label="Item">
          <TextInput
            value={item}
            onChangeText={setItem}
            ref={itemRef}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => amountRef.current?.focus()}
            placeholder="What you bought"
            placeholderTextColorClassName="accent-muted"
            className={INPUT}
          />
        </Field>
        <Field label="Total" error={submitted ? amountError : null}>
          <View className="gap-2">
            <TextInput
              value={amount}
              onChangeText={setAmount}
              ref={amountRef}
              placeholder="0.00"
              placeholderTextColorClassName="accent-muted"
              keyboardType="decimal-pad"
              className={cn(INPUT, 'font-mono', submitted && amountError && 'border-danger')}
            />
            <PillGroup options={CURRENCIES} value={currency} onChange={setCurrency} />
          </View>
        </Field>

        <Surface className="rounded-2xl border border-border px-4 py-2">
          <PurchaseDateField value={date} onChange={setDate} />
        </Surface>

        <Field label="Return window">
          <View className="gap-2">
            <PillGroup
              options={RETURN_OPTIONS}
              value={returnChoice}
              onChange={(v) => {
                setReturnChoice(v);
                setStoreType(null);
              }}
            />
            {returnChoice === 'custom' ? (
              <TextInput
                value={customDays}
                onChangeText={setCustomDays}
                placeholder="Days to return, e.g. 100"
                placeholderTextColorClassName="accent-muted"
                keyboardType="number-pad"
                className={INPUT}
              />
            ) : null}
            <Text className="px-1 text-sm text-muted">
              {deadlinePreview ? `Return by ${formatDate(deadlinePreview)}. We'll remind you 2 days before.` : 'Not returnable.'}
            </Text>
          </View>
        </Field>

        <Field label="Warranty">
          <PillGroup
            options={WARRANTY_OPTIONS}
            value={warranty}
            onChange={(v) => {
              setWarranty(v);
              setStoreType(null);
            }}
          />
        </Field>

        <Field label="Notes">
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Serial number, order number, where the box is"
            placeholderTextColorClassName="accent-muted"
            className="min-h-20 rounded-xl border border-border bg-surface px-4 py-3 text-base text-foreground"
            multiline
            textAlignVertical="top"
          />
        </Field>

        <Pressable onPress={onSave} isDisabled={saving} accessibilityRole="button">
          <View className="min-h-13 flex-row items-center justify-center gap-2 rounded-2xl bg-accent py-4">
            <Icon sf="checkmark.seal.fill" ion="checkmark-circle" size={18} color={accentFg} />
            <Text className="text-base font-bold text-accent-foreground">{existing ? 'Save changes' : 'Save receipt'}</Text>
          </View>
        </Pressable>
        <Text className="px-4 text-center text-xs" style={{ color: muted }}>
          Stored only on this phone. No account, no cloud.
        </Text>
      </KeyboardAwareScrollView>
      <KeyboardToolbar doneText="Done" />
      <PdfViewer uri={pdfOpen ? (pdf?.uri ?? null) : null} name={pdf?.name ?? ''} onClose={() => setPdfOpen(false)} onShare={() => pdf && void sharePdf(pdf.uri, pdf.name)} />
    </View>
  );
}
