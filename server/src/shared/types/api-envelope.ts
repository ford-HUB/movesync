export interface FieldError {
    path: string;
    message: string;
}

export interface SuccessEnvelope<T> {
    ok: true;
    message?: string;
    data: T | null;
}

export interface ErrorEnvelope {
    ok: false;
    message: string;
    errors?: FieldError[];
}
