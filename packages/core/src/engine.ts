import { missingFieldError, type LicenseRequestFields } from "./body.js";
import {
  computeStatus,
  isUnlimited,
  toInstancePayload,
  toLicenseKeyPayload,
  toMetaPayload,
} from "./payload.js";
import { nowLsTimestamp } from "./time.js";
import {
  LS_ERRORS,
  type ActivateResponse,
  type DeactivateResponse,
  type EngineResult,
  type StoredInstance,
  type StoredLicenseKey,
  type ValidateResponse,
} from "./types.js";

export interface ActivateMutation {
  type: "create_instance";
  instance: StoredInstance;
}

export interface DeactivateMutation {
  type: "delete_instance";
  instanceId: string;
}

export interface ActivateEngineResult extends EngineResult<ActivateResponse> {
  mutation?: ActivateMutation;
}

export interface DeactivateEngineResult extends EngineResult<DeactivateResponse> {
  mutation?: DeactivateMutation;
}

export function activateLicense(
  key: StoredLicenseKey | null,
  fields: LicenseRequestFields,
  options: { now?: Date; instanceId?: string } = {},
): ActivateEngineResult {
  const missing: string[] = [];
  if (!fields.license_key) missing.push("license_key");
  if (!fields.instance_name) missing.push("instance_name");
  if (missing.length > 0) {
    return { status: 422, body: missingFieldError(missing) };
  }

  if (!key) {
    return {
      status: 404,
      body: { activated: false, error: LS_ERRORS.notFound },
    };
  }

  const now = options.now ?? new Date();
  const payload = toLicenseKeyPayload(key, now);
  const meta = toMetaPayload(key);
  const status = computeStatus(key, now);

  if (status === "disabled") {
    return {
      status: 400,
      body: { activated: false, error: LS_ERRORS.disabled, license_key: payload, meta },
    };
  }
  if (status === "expired") {
    return {
      status: 400,
      body: { activated: false, error: LS_ERRORS.expired, license_key: payload, meta },
    };
  }
  if (!key.subscription_active) {
    return {
      status: 400,
      body: {
        activated: false,
        error: LS_ERRORS.subscriptionInactive,
        license_key: payload,
        meta,
      },
    };
  }
  if (!isUnlimited(key.activation_limit) && key.instances.length >= (key.activation_limit ?? 0)) {
    return {
      status: 400,
      body: {
        activated: false,
        error: LS_ERRORS.activationLimit,
        license_key: { ...payload, activation_usage: key.instances.length },
        meta,
      },
    };
  }

  const instance: StoredInstance = {
    id: options.instanceId ?? crypto.randomUUID(),
    name: fields.instance_name as string,
    created_at: nowLsTimestamp(now),
  };
  const nextKey: StoredLicenseKey = {
    ...key,
    instances: [...key.instances, instance],
  };

  return {
    status: 200,
    body: {
      activated: true,
      error: null,
      license_key: toLicenseKeyPayload(nextKey, now),
      instance: toInstancePayload(instance),
      meta,
    },
    mutation: { type: "create_instance", instance },
  };
}

export function validateLicense(
  key: StoredLicenseKey | null,
  fields: LicenseRequestFields,
  options: { now?: Date } = {},
): EngineResult<ValidateResponse> {
  if (!fields.license_key) {
    return { status: 422, body: missingFieldError(["license_key"]) };
  }
  if (!key) {
    return {
      status: 404,
      body: { valid: false, error: LS_ERRORS.notFound },
    };
  }

  const now = options.now ?? new Date();
  const payload = toLicenseKeyPayload(key, now);
  const meta = toMetaPayload(key);
  const status = computeStatus(key, now);

  let instance: StoredInstance | null = null;
  if (fields.instance_id) {
    instance = key.instances.find((item) => item.id === fields.instance_id) ?? null;
    if (!instance) {
      return {
        status: 404,
        body: {
          valid: false,
          error: LS_ERRORS.instanceNotFound,
          license_key: payload,
          instance: null,
          meta,
        },
      };
    }
  }

  if (status === "disabled") {
    return {
      status: 400,
      body: {
        valid: false,
        error: LS_ERRORS.disabled,
        license_key: payload,
        instance: instance ? toInstancePayload(instance) : null,
        meta,
      },
    };
  }
  if (status === "expired") {
    return {
      status: 400,
      body: {
        valid: false,
        error: LS_ERRORS.expired,
        license_key: payload,
        instance: instance ? toInstancePayload(instance) : null,
        meta,
      },
    };
  }

  return {
    status: 200,
    body: {
      valid: true,
      error: null,
      license_key: payload,
      instance: instance ? toInstancePayload(instance) : null,
      meta,
    },
  };
}

export function deactivateLicense(
  key: StoredLicenseKey | null,
  fields: LicenseRequestFields,
  options: { now?: Date; previouslyDeactivated?: boolean } = {},
): DeactivateEngineResult {
  const missing: string[] = [];
  if (!fields.license_key) missing.push("license_key");
  if (!fields.instance_id) missing.push("instance_id");
  if (missing.length > 0) {
    return { status: 422, body: missingFieldError(missing) };
  }
  if (!key) {
    return {
      status: 404,
      body: { deactivated: false, error: LS_ERRORS.notFound },
    };
  }

  const now = options.now ?? new Date();
  const instance = key.instances.find((item) => item.id === fields.instance_id);

  if (!instance) {
    if (options.previouslyDeactivated) {
      return {
        status: 200,
        body: {
          deactivated: true,
          error: null,
          license_key: toLicenseKeyPayload(key, now),
          meta: toMetaPayload(key),
        },
      };
    }
    return {
      status: 404,
      body: {
        deactivated: false,
        error: LS_ERRORS.instanceNotFound,
        license_key: toLicenseKeyPayload(key, now),
        meta: toMetaPayload(key),
      },
    };
  }

  const nextKey: StoredLicenseKey = {
    ...key,
    instances: key.instances.filter((item) => item.id !== instance.id),
  };

  return {
    status: 200,
    body: {
      deactivated: true,
      error: null,
      license_key: toLicenseKeyPayload(nextKey, now),
      meta: toMetaPayload(key),
    },
    mutation: { type: "delete_instance", instanceId: instance.id },
  };
}
