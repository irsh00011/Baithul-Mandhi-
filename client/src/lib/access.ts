export const normalizePin = (value: string) => value.replace(/\D/g, "").slice(0, 8);

export const matchesAccessPin = (enteredPin: string, configuredPin: string) => {
  return configuredPin.length > 0 && normalizePin(enteredPin) === configuredPin;
};
