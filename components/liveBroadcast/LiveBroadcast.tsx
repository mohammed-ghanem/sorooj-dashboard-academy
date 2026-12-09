/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { Radio, CalendarClock } from "lucide-react";
import { toast } from "sonner";

import { useSessionReady } from "@/hooks/useSessionReady";
import TranslateHook from "@/translate/TranslateHook";
import LangUseParams from "@/translate/LangUseParams";
import { dash } from "@/constants/dashboardUi";
import { cn } from "@/lib/utils";
import {
  useGetLiveBroadcastQuery,
  useUpdateLiveBroadcastMutation,
} from "@/store/liveBroadcast/liveBroadcastApi";
import {
  type ILiveBroadcast,
  clearedLiveBroadcastPayload,
  emptyLiveBroadcast,
} from "@/types/liveBroadcast";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import AppContactsSkeleton from "@/components/skeleton/AppContactsSkeleton";
import DatePickerField from "@/components/shared/DatePickerField";

function isYoutubeUrl(value: string) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    return (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtu.be" ||
      host === "youtube-nocookie.com"
    );
  } catch {
    return false;
  }
}

function youtubeEmbedUrl(value: string) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (!host.endsWith("youtube.com")) return null;
    const watchId = url.searchParams.get("v");
    if (watchId) return `https://www.youtube.com/embed/${watchId}`;
    const parts = url.pathname.split("/").filter(Boolean);
    const marker = parts.findIndex((part) => part === "live" || part === "embed");
    const id = marker >= 0 ? parts[marker + 1] : "";
    return id ? `https://www.youtube.com/embed/${id}` : null;
  } catch {
    return null;
  }
}

export default function LiveBroadcast() {
  const sessionReady = useSessionReady();
  const translate = TranslateHook();
  const lang = LangUseParams() ?? "ar";
  const pageDir = lang === "ar" ? "rtl" : "ltr";
  const t = translate?.pages?.liveBroadcast;

  const { data, isLoading, isError } = useGetLiveBroadcastQuery(undefined, {
    skip: !sessionReady,
  });
  const [updateLiveBroadcast, { isLoading: saving }] =
    useUpdateLiveBroadcastMutation();
  const [form, setForm] = useState<ILiveBroadcast>(emptyLiveBroadcast);

  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  if (!sessionReady || isLoading) {
    return <AppContactsSkeleton />;
  }

  if (isError) {
    return (
      <div
        className={cn(dash.formPage, "text-center text-muted-foreground")}
        dir={pageDir}
      >
        {t?.loadFailed ?? "تعذر تحميل البث المباشر"}
      </div>
    );
  }

  const embedUrl = isYoutubeUrl(form.youtube_url)
    ? youtubeEmbedUrl(form.youtube_url)
    : null;

  const setField = <K extends keyof ILiveBroadcast>(
    key: K,
    value: ILiveBroadcast[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const showError = (err: unknown) => {
    const errorData =
      err && typeof err === "object" && "data" in err
        ? (err as { data?: any }).data
        : err;
    if (errorData?.errors) {
      Object.values(errorData.errors).forEach((messages: any) => {
        const list = Array.isArray(messages) ? messages : [messages];
        list.forEach((msg: string) => toast.error(String(msg)));
      });
      return;
    }
    toast.error(
      errorData?.message ||
        t?.saveFailed ||
        (lang === "ar"
          ? "تعذر حفظ البث المباشر"
          : "Could not save the live broadcast"),
    );
  };

  const nullable = (value: string) => {
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
  };

  const save = async () => {
    const youtubeUrl = form.youtube_url.trim();
    if (youtubeUrl && !isYoutubeUrl(youtubeUrl)) {
      toast.error(t?.urlInvalid ?? "الرابط يجب أن يكون من يوتيوب");
      return;
    }

    try {
      const res = await updateLiveBroadcast({
        youtube_url: nullable(form.youtube_url),
        description: nullable(form.description),
        broadcast_date: nullable(form.broadcast_date),
        start_time: nullable(form.start_time),
        is_visible: form.is_visible,
      }).unwrap();
      setForm(res.broadcast.youtube_url ? res.broadcast : emptyLiveBroadcast());
      toast.success(
        res.message ||
          t?.saved ||
          (lang === "ar" ? "تم حفظ البث المباشر" : "Live broadcast saved"),
      );
    } catch (err) {
      showError(err);
    }
  };

  const clearFields = async () => {
    setForm(emptyLiveBroadcast());
    try {
      const res = await updateLiveBroadcast(
        clearedLiveBroadcastPayload(),
      ).unwrap();
      setForm(emptyLiveBroadcast());
      toast.success(
        res.message ||
          t?.cleared ||
          (lang === "ar" ? "تم تفريغ البث المباشر" : "Live broadcast cleared"),
      );
    } catch (err) {
      showError(err);
    }
  };

  return (
    <div className={dash.formPage} dir={pageDir}>
      <Card className={dash.formCard}>
        <CardHeader className={dash.formCardHeader}>
          <CardTitle className="flex flex-wrap items-start gap-4 text-xl font-bold text-slate-900 md:text-2xl">
            <span className={dash.pageIconBox}>
              <Radio className="h-6 w-6" />
            </span>
            <div className="min-w-0 space-y-2">
              <span className="block leading-tight">
                {t?.title ?? "البث المباشر"}
              </span>
              <CardDescription className={cn(dash.listDescription, "mt-0")}>
                {t?.description ??
                  "أضف رابط بث يوتيوب وحدد تاريخه ووقت بدايته."}
              </CardDescription>
            </div>
          </CardTitle>
        </CardHeader>

        <CardContent className={cn(dash.formCardContent, "space-y-8")}>
          <section className={dash.sectionNeutral}>
            <div
              className={cn(
                "mb-6 flex",
                pageDir === "rtl" ? "justify-end" : "justify-start",
              )}
            >
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 rounded-xl border-rose-200 px-4 text-sm font-semibold text-rose-700 hover:bg-rose-50"
                    disabled={saving}
                  >
                    {t?.clear ?? "تفريغ الحقول"}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent dir={pageDir}>
                  <AlertDialogHeader className="text-center">
                    <AlertDialogTitle className="text-xl font-bold">
                      {t?.clearConfirmTitle ?? "تأكيد التفريغ"}
                    </AlertDialogTitle>
                    <AlertDialogDescription className="text-base font-semibold text-slate-700">
                      {t?.clearConfirmMessage ??
                        "هل أنت متأكد من تفريغ جميع الحقول؟"}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter className="gap-2">
                    <AlertDialogCancel disabled={saving}>
                      {t?.clearCancel ?? "إلغاء"}
                    </AlertDialogCancel>
                    <AlertDialogAction
                      className="bg-rose-600 text-white hover:bg-rose-700"
                      disabled={saving}
                      onClick={() => void clearFields()}
                    >
                      {t?.clearConfirm ?? "تفريغ"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
            <div className="mb-6 flex flex-wrap items-start gap-4">
              <span className={dash.sectionIconWrap}>
                <CalendarClock className="h-5 w-5" />
              </span>
              <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                {data?.youtube_url
                  ? (t?.scheduledHint ?? "يمكنك تعديل موعد البث أو إخفاءه.")
                  : (t?.emptyHint ??
                    "لا يوجد بث مجدول حاليًا. أدخل البيانات ثم احفظ.")}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6">
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="live-youtube" className="font-semibold text-slate-800">
                  {t?.youtubeUrl ?? "رابط يوتيوب"}
                </Label>
                <Input
                  id="live-youtube"
                  value={form.youtube_url}
                  onChange={(event) => setField("youtube_url", event.target.value)}
                  placeholder="https://www.youtube.com/watch?v="
                  dir="ltr"
                  className={cn("h-11", dash.input)}
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="live-description" className="font-semibold text-slate-800">
                  {t?.descriptionLabel ?? "الوصف"}
                </Label>
                <Textarea
                  id="live-description"
                  value={form.description}
                  onChange={(event) => setField("description", event.target.value)}
                  placeholder={t?.descriptionPlaceholder ?? "وصف البث"}
                  className={cn("min-h-28 rounded-xl", dash.input)}
                />
              </div>

              <div className="space-y-2">
                <Label className="font-semibold text-slate-800">
                  {t?.broadcastDate ?? "تاريخ البث"}
                </Label>
                <DatePickerField
                  id="live-date"
                  value={form.broadcast_date}
                  onChange={(value) => setField("broadcast_date", value)}
                  placeholder={t?.datePlaceholder ?? "اختر التاريخ"}
                  yearsBack={0}
                  yearsForward={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="live-time" className="font-semibold text-slate-800">
                  {t?.startTime ?? "وقت البداية"}
                </Label>
                <Input
                  id="live-time"
                  type="time"
                  value={form.start_time}
                  onChange={(event) => setField("start_time", event.target.value)}
                  dir="ltr"
                  className={cn("h-11", dash.input)}
                />
              </div>

              <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-4 py-3 md:col-span-2">
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    {t?.visible ?? "إظهار البث"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {t?.visibleHint ?? "عند الإيقاف لن يظهر البث للزوار."}
                  </p>
                </div>
                <div dir="ltr">
                  <Switch
                    className={dash.statusSwitch}
                    checked={form.is_visible}
                    onCheckedChange={(checked) => setField("is_visible", checked)}
                  />
                </div>
              </div>
            </div>

            <Button
              type="button"
              className={dash.formSubmit}
              disabled={saving}
              onClick={() => void save()}
            >
              {saving
                ? (t?.saving ?? "جارٍ الحفظ...")
                : (t?.save ?? "حفظ")}
            </Button>
          </section>

          {embedUrl ? (
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
              <iframe
                src={embedUrl}
                title={t?.preview ?? "معاينة البث"}
                className="aspect-video w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </section>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
