import type { Metadata } from "next";
import { PageHead } from "@/components/app-shell";
import { Proof } from "@/components/proof";

export const metadata: Metadata = {
  title: "Deployment proof · Blink Protocol",
  description: "Every Blink contract on mainnet, with the transactions that created it and live checks you can run.",
};

export default function ProofPage() {
  return (
    <>
      <PageHead k="Mainnet" title="Deployment proof" sub="Every Blink contract on mainnet, with the transactions that created it and live checks you can run from this page." />
      <Proof />
    </>
  );
}
