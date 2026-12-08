"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { Tag3DStudio } from "@/components/Tag3DStudio";
import { API_URL } from "@/lib/api";

export default function AdminStudioPage() {
  const params = useParams<{ code: string }>();
  const searchParams = useSearchParams();
  const code = (params?.code || "").toUpperCase();
  const from = searchParams.get("from") === "tags" ? "/tags" : "/pets";

  const [petName, setPetName] = useState("");
  const [petPhone, setPetPhone] = useState("");

  useEffect(() => {
    if (!code) return;
    fetch(`${API_URL}/api/v1/public/tags/${encodeURIComponent(code)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.pet) {
          setPetName(data.pet.name || "");
          setPetPhone(data.pet.contact_phone || "");
        }
      })
      .catch(() => {
        // Ignore if empty tag or offline
      });
  }, [code]);

  return (
    <AdminShell>
      <Tag3DStudio
        code={code}
        initialPetName={petName}
        initialPetPhone={petPhone}
        backHref={from}
      />
    </AdminShell>
  );
}
