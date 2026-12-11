"use client";

import { useState } from "react";

import { updateProfile } from "@/src/learner/profile-actions";

type ProfileFields = {
  name: string;
  email: string;
  phone: string;
  organization: string;
  jobTitle: string;
  city: string;
  image: string | null;
};

export function ProfileForm({ profile, notice }: { profile: ProfileFields; notice?: string }) {
  const [preview, setPreview] = useState(profile.image);
  const initial = profile.name.trim().charAt(0).toUpperCase() || "L";

  return (
    <form action={updateProfile} className="mt-5 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#e4eef3]">
      <div className="flex flex-wrap items-center gap-4">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="h-16 w-16 rounded-full object-cover ring-2 ring-[#d7e8e6]" />
        ) : (
          <span className="grid h-16 w-16 place-items-center rounded-full bg-[#14c4b0] text-xl font-extrabold text-[#07312e]">{initial}</span>
        )}
        <label className="text-sm font-semibold text-[#0e9b8d]">
          Add photo
          <input
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="mt-1 block text-sm font-normal text-[#3e5870] file:mr-3 file:rounded-full file:border-0 file:bg-[#e7f8f6] file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-[#0e9b8d]"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              setPreview(URL.createObjectURL(file));
            }}
          />
        </label>
      </div>
      <p className="mt-2 text-xs text-[#5c6f80]">JPG, PNG, or WebP. Up to 1.2 MB.</p>
      {notice ? <p className="mt-3 text-sm font-semibold text-[#0e9b8d]">{notice}</p> : null}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="text-sm text-[#5c6f80]">
          Name
          <input name="name" required minLength={2} maxLength={255} defaultValue={profile.name} className="mt-1 h-10 w-full rounded-xl border border-[#d7e4ec] px-3 text-sm font-semibold text-[#10253f]" />
        </label>
        <label className="text-sm text-[#5c6f80]">
          Email
          <input value={profile.email} readOnly className="mt-1 h-10 w-full rounded-xl border border-[#e4eef3] bg-[#f4fbfa] px-3 text-sm font-semibold text-[#5c6f80]" />
        </label>
        <label className="text-sm text-[#5c6f80]">
          Phone
          <input name="phone" maxLength={32} defaultValue={profile.phone} className="mt-1 h-10 w-full rounded-xl border border-[#d7e4ec] px-3 text-sm font-semibold text-[#10253f]" />
        </label>
        <label className="text-sm text-[#5c6f80]">
          Organization
          <input name="organization" maxLength={255} defaultValue={profile.organization} className="mt-1 h-10 w-full rounded-xl border border-[#d7e4ec] px-3 text-sm font-semibold text-[#10253f]" />
        </label>
        <label className="text-sm text-[#5c6f80]">
          Role
          <input name="jobTitle" maxLength={255} defaultValue={profile.jobTitle} className="mt-1 h-10 w-full rounded-xl border border-[#d7e4ec] px-3 text-sm font-semibold text-[#10253f]" />
        </label>
        <label className="text-sm text-[#5c6f80]">
          City
          <input name="city" maxLength={255} defaultValue={profile.city} className="mt-1 h-10 w-full rounded-xl border border-[#d7e4ec] px-3 text-sm font-semibold text-[#10253f]" />
        </label>
      </div>
      <button type="submit" className="mt-5 rounded-full bg-[#14c4b0] px-5 py-2.5 text-sm font-semibold text-white">
        Save profile
      </button>
    </form>
  );
}
