"use client";

interface FieldErrorProps {
  id: string;
  message?: string;
}

export default function FieldError({ id, message }: FieldErrorProps) {
  if (!message) {
    return null;
  }
  return (
    <p id={id} className="mt-1 text-xs text-semantic-error">
      {message}
    </p>
  );
}
