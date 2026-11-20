import { useMutation } from '@tanstack/react-query';

import { authService } from '@/services/auth-service';

export const useEmailSignIn = () => useMutation({ mutationFn: authService.signInWithEmail });
export const useGoogleSignIn = () => useMutation({ mutationFn: authService.signInWithGoogle });
export const useSendOtp = () => useMutation({ mutationFn: authService.sendOtp });
export const useVerifyOtp = () => useMutation({ mutationFn: authService.verifyOtp });
export const useRegisterCommuter = () => useMutation({ mutationFn: authService.registerCommuter });
export const useRegisterDriver = () => useMutation({ mutationFn: authService.registerDriver });
export const usePasswordReset = () => useMutation({ mutationFn: authService.requestPasswordReset });
