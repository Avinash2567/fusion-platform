import { request } from './client'

export interface WorkerCertificate {
  id: number
  workerId: number
  title: string
  issuer: string
  referenceCode: string
  fileName: string
  status?: string
  createdAt?: string
}

export interface SubmitCertificateRequest {
  title: string
  issuer: string
  referenceCode: string
  fileName: string
}

export type CertificateVerificationStatus = 'VERIFIED' | 'REJECTED'

export const listPendingCertificates = () =>
  request<WorkerCertificate[]>('/certificates/pending')

export const listWorkerCertificates = (workerId: number) =>
  request<WorkerCertificate[]>(`/certificates/worker/${workerId}`)

export const submitCertificate = (payload: SubmitCertificateRequest) =>
  request<WorkerCertificate>('/certificates', { method: 'POST', body: payload })

export const verifyCertificate = (id: number, status: CertificateVerificationStatus) =>
  request<WorkerCertificate>(`/certificates/${id}/verify`, { method: 'PUT', body: { status } })
