"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, ArrowRight, Clock, Trash2, TriangleAlert } from "lucide-react";
import {
  formatDateTime,
  formatRelativeTime,
  profileToFormValues,
  type SearchProfile,
  type SearchProfileInput,
} from "@rentlens/shared";
import { ProfileForm } from "@/components/profile/profile-form";
import { Button } from "@/components/ui/button";
import { ApiError, api } from "@/lib/api";
import { useToast } from "@/lib/toast";
import { notifyProfilesChanged } from "@/lib/use-profiles";

export default function EditProfilePage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const { toast } = useToast();
  const [profile, setProfile] = useState<SearchProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await api.getProfile(id);
      setProfile(data);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          router.replace("/login");
          return;
        }
        setLoadError(err.status === 404 ? "This search profile doesn't exist or was deleted." : err.message);
      } else {
        setLoadError("Could not load this search profile.");
      }
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleUpdate(input: SearchProfileInput) {
    setSaving(true);
    try {
      const updated = await api.updateProfile(id, input);
      setProfile(updated);
      notifyProfilesChanged();
      toast({ title: "Profile updated", description: `Changes to “${updated.name}” are saved.` });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          router.replace("/login");
          return;
        }
        toast({ title: "Could not save changes", description: err.message, variant: "error" });
      } else {
        toast({
          title: "Could not save changes",
          description: "Something went wrong. Please try again.",
          variant: "error",
        });
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await api.deleteProfile(id);
      notifyProfilesChanged();
      toast({ title: "Profile deleted", description: "The search profile and its criteria were removed." });
      router.push("/dashboard");
    } catch (err) {
      setDeleting(false);
      setConfirmDelete(false);
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/login");
        return;
      }
      toast({
        title: "Could not delete profile",
        description: err instanceof ApiError ? err.message : "Something went wrong. Please try again.",
        variant: "error",
      });
    }
  }

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="h-5 w-32 animate-pulse rounded-full bg-forest/[0.06]" />
        <div className="h-14 w-2/3 animate-pulse rounded-2xl bg-surface/80" />
        <div className="h-64 animate-pulse rounded-3xl border border-line bg-surface/70" />
        <div className="h-64 animate-pulse rounded-3xl border border-line bg-surface/70" />
      </div>
    );
  }

  if (loadError || !profile) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-line bg-surface p-8 text-center shadow-card">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-danger-soft text-danger">
          <AlertCircle className="h-5 w-5" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-medium text-ink">We couldn&apos;t open that profile</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">{loadError ?? "Search profile not found."}</p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-forest px-5 text-sm font-semibold text-cream transition hover:bg-pine"
        >
          <ArrowLeft className="h-4 w-4" /> Back to overview
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted transition hover:text-forest"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to overview
        </Link>
        <div className="mt-4 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-moss">Edit search profile</p>
            <h1 className="mt-2 font-display text-4xl font-medium leading-tight text-ink sm:text-[2.6rem]">
              {profile.name}
            </h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" /> Updated {formatRelativeTime(profile.updatedAt)}
              </span>
              <span>Created {formatDateTime(profile.createdAt)}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/dashboard/search?profile=${profile.id}`}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[13px] font-semibold text-ink transition hover:border-moss/40 hover:bg-cream"
            >
              View criteria &amp; results <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </Button>
          </div>
        </div>
      </div>

      <ProfileForm
        key={profile.id}
        initialValues={profileToFormValues(profile)}
        mode="edit"
        submitting={saving}
        submitLabel="Save changes"
        onSubmit={handleUpdate}
        onCancel={() => router.push("/dashboard")}
      />

      {confirmDelete ? (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-title"
        >
          <button
            type="button"
            className="absolute inset-0 bg-pine/55 backdrop-blur-sm"
            onClick={() => (deleting ? undefined : setConfirmDelete(false))}
            aria-label="Cancel delete"
          />
          <div className="relative w-full max-w-md animate-fade-up rounded-3xl border border-line bg-surface p-6 shadow-pop">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-danger-soft text-danger">
              <TriangleAlert className="h-5 w-5" />
            </span>
            <h2 id="delete-title" className="mt-4 font-display text-2xl font-medium text-ink">
              Delete &ldquo;{profile.name}&rdquo;?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              This removes the search profile, its areas and all criteria permanently. It can&apos;t be undone.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setConfirmDelete(false)} disabled={deleting}>
                Keep profile
              </Button>
              <Button variant="danger" onClick={handleDelete} loading={deleting}>
                <Trash2 className="h-4 w-4" /> Delete profile
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
