export type FeatureActions = {
  setBusy: (busy: boolean) => void;
  setError: (message: string) => void;
  refreshAfterSave: (message: string) => Promise<void>;
};

export type RunLoadAction = (load: () => Promise<void>, message: string) => Promise<void>;
