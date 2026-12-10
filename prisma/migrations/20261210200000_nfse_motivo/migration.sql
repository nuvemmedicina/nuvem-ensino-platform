-- Motivo do erro da nota fiscal (statusDescription do Asaas), mostrado no /admin/pagamentos.
ALTER TABLE "Payment" ADD COLUMN "nfseMotivo" TEXT;
