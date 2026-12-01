'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { billingService } from '@/services/billing.service';
import { useAuth } from '@/providers/auth-provider';
import { paymentsQueryKeys } from '@/hooks/use-payments';
import { subscriptionsQueryKeys } from '@/hooks/use-subscriptions';
import type { CreateManualPaymentPayload, InitializePaymentPayload, PaymentType, SubscriptionPlan } from '@/types/billing';

export const billingQueryKeys = {
  all: ['billing'] as const,
  plans: () => ['billing', 'plan-config'] as const,
  myPayments: (principal: string) => ['billing', 'my-payments', principal] as const,
  adminPayments: (principal: string) => ['billing', 'admin-payments', principal] as const,
  pendingPayments: (principal: string) => ['billing', 'pending-payments', principal] as const,
  mySubscription: (principal: string) => ['billing', 'my-subscription', principal] as const,
  subscriptionStatus: (principal: string) => ['billing', 'subscription-status', principal] as const,
  upgradePrice: (principal: string) => ['billing', 'upgrade-price', principal] as const,
};

function useBillingPrincipal() {
  const { user, token, loading } = useAuth();
  return {
    principal: String(user?.userId ?? (token ? 'authenticated' : 'anonymous')),
    loading,
    authenticated: Boolean(user || token),
  };
}

export function usePlanConfig() {
  return useQuery({ queryKey: billingQueryKeys.plans(), queryFn: billingService.getPlanConfig, staleTime: 60_000 });
}

export function useUpdatePlanConfig() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: billingService.updatePlanConfig,
    onSuccess: (data) => client.setQueryData(billingQueryKeys.plans(), data),
  });
}

export function useMyPayments() {
  const { principal, loading, authenticated } = useBillingPrincipal();
  return useQuery({
    queryKey: billingQueryKeys.myPayments(principal),
    queryFn: billingService.getMyPayments,
    staleTime: 10_000,
    enabled: !loading && authenticated,
  });
}

export function useAdminPayments() {
  const { principal, loading, authenticated } = useBillingPrincipal();
  return useQuery({
    queryKey: billingQueryKeys.adminPayments(principal),
    queryFn: billingService.getAdminPayments,
    enabled: !loading && authenticated,
  });
}

export function usePendingPayments() {
  const { principal, loading, authenticated } = useBillingPrincipal();
  return useQuery({
    queryKey: billingQueryKeys.pendingPayments(principal),
    queryFn: billingService.getPendingPayments,
    refetchInterval: 30_000,
    enabled: !loading && authenticated,
  });
}

export function usePaymentActions() {
  const client = useQueryClient();
  const refresh = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: billingQueryKeys.all }),
      client.invalidateQueries({ queryKey: paymentsQueryKeys.all }),
      client.invalidateQueries({ queryKey: subscriptionsQueryKeys.all }),
    ]);
  };
  return {
    createManual: useMutation({ mutationFn: (payload: CreateManualPaymentPayload) => billingService.createManualPayment(payload), onSuccess: refresh }),
    approve: useMutation({ mutationFn: (id: string) => billingService.approvePayment(id), onSuccess: refresh }),
    reject: useMutation({ mutationFn: (id: string) => billingService.rejectPayment(id), onSuccess: refresh }),
    initializePaystack: useMutation({ mutationFn: (payload: InitializePaymentPayload) => billingService.initializePaystackPayment(payload) }),
    verifyPaystack: useMutation({ mutationFn: (reference: string) => billingService.verifyPaystackPayment(reference), onSuccess: refresh }),
  };
}

export function useMySubscription() {
  const { principal, loading, authenticated } = useBillingPrincipal();
  return useQuery({
    queryKey: billingQueryKeys.mySubscription(principal),
    queryFn: billingService.getMySubscription,
    enabled: !loading && authenticated,
  });
}

export function useSubscriptionStatus() {
  const { principal, loading, authenticated } = useBillingPrincipal();
  return useQuery({
    queryKey: billingQueryKeys.subscriptionStatus(principal),
    queryFn: billingService.getSubscriptionStatus,
    staleTime: 15_000,
    enabled: !loading && authenticated,
  });
}

export function useUpgradePrice() {
  const { principal, loading, authenticated } = useBillingPrincipal();
  return useQuery({
    queryKey: billingQueryKeys.upgradePrice(principal),
    queryFn: billingService.getUpgradePrice,
    staleTime: 60_000,
    enabled: !loading && authenticated,
  });
}

/** Build a valid Paystack request without reintroducing the removed OPay gateway. */
export function paystackPayload(type: PaymentType, target: SubscriptionPlan): InitializePaymentPayload {
  return { gateway: 'paystack', type, target };
}


