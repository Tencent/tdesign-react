import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { merge } from 'lodash-es';
import {
  formatToUploadFile,
  getDisplayFiles,
  getFilesAndErrors,
  getTriggerTextField,
  upload,
  validateFile,
} from '@tdesign/common-js/upload/main';
import { getFileList } from '@tdesign/common-js/upload/utils';

import useConfig from '../../hooks/useConfig';
import useControlled from '../../hooks/useControlled';
import { useLocaleReceiver } from '../../locale/LocalReceiver';

import type { ChangeEventHandler, ClipboardEventHandler, MouseEvent } from 'react';
import type { InnerProgressContext, OnResponseErrorContext, SuccessContext } from '@tdesign/common-js/upload/types';
import type { SizeLimitObj, TdUploadProps, UploadChangeContext, UploadFile, UploadRemoveContext } from '../type';

/**
 * 上传组件全部逻辑，方便脱离 UI，自定义 UI 组件
 */
export default function useUpload(props: TdUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  // TODO: Form 表单控制上传组件是否禁用
  const { disabled, autoUpload, isBatchUpload } = props;
  const { classPrefix } = useConfig();
  const [globalLocale, t] = useLocaleReceiver('upload');

  const [uploadValue, setUploadValue] = useControlled(props, 'files', props.onChange);

  const xhrReq = useRef<{ files: UploadFile[]; xhrReq: XMLHttpRequest }[]>([]);
  const mountedRef = useRef(true);

  const [toUploadFiles, setToUploadFiles] = useState<UploadFile[]>([]);
  const [sizeOverLimitMessage, setSizeOverLimitMessage] = useState('');
  const [update, forceUpdate] = useState({});

  const abortRequests = useCallback(() => {
    const requests = xhrReq.current;
    xhrReq.current = [];
    requests.forEach(({ xhrReq: request }) => request.abort());
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRequests();
    };
  }, [abortRequests]);

  const locale = useMemo(() => merge({}, globalLocale, props.locale), [globalLocale, props.locale]);

  const tipsClasses = `${classPrefix}-upload__tips ${classPrefix}-size-s`;
  const errorClasses = [tipsClasses].concat(`${classPrefix}-upload__tips-error`);
  const placeholderClass = `${classPrefix}-upload__placeholder`;

  // 单文件场景：触发元素文本
  const triggerUploadText = useMemo(() => {
    const field = getTriggerTextField({
      isBatchUpload,
      multiple: props.multiple,
      status: uploadValue?.[0]?.status,
      autoUpload,
    });
    return locale.triggerUploadText[field];
  }, [locale.triggerUploadText, uploadValue, props.multiple, isBatchUpload, autoUpload]);

  const [uploading, setUploading] = useState(false);

  // 当前批次结束时，其他批次的请求可能仍在上传
  const syncUploading = () => {
    setUploading(xhrReq.current.some(({ xhrReq: request }) => request.readyState !== request.DONE));
  };

  // 文件列表显示的内容（自动上传和非自动上传有所不同）
  const [displayFiles, setDisplayFiles] = useState(uploadValue || []);
  useEffect(() => {
    const files = getDisplayFiles({
      multiple: props.multiple,
      toUploadFiles,
      uploadValue: uploadValue ? [...uploadValue] : [],
      autoUpload,
      isBatchUpload,
    });
    setDisplayFiles(files);
  }, [props.multiple, toUploadFiles, uploadValue, autoUpload, isBatchUpload, update]);

  const uploadFilePercent = (params: { file: UploadFile; percent: number }) => {
    if (!mountedRef.current) return;
    const { file, percent } = params;
    if (autoUpload) {
      const index = toUploadFiles.findIndex((item) => file.raw === item.raw);
      const newFiles = [...toUploadFiles];
      newFiles[index] = { ...newFiles[index], percent };
      setToUploadFiles(newFiles);
    } else {
      const index = uploadValue.findIndex((item) => file.raw === item.raw);
      uploadValue[index] = { ...uploadValue[index], percent };
      /**
       * 使用强制更新，修复手动自定义上传的percent无效
       * https://github.com/Tencent/tdesign-react/issues/2893
       */
      forceUpdate({});
    }
  };

  const updateProgress = (
    p: InnerProgressContext | SuccessContext | OnResponseErrorContext,
    toFiles: UploadFile[],
    trigger: 'progress' | 'progress-success' | 'progress-fail',
  ) => {
    if (props.autoUpload) {
      setToUploadFiles([...toFiles]);
    } else {
      setUploadValue([...uploadValue], {
        e: p.event,
        trigger,
        index: uploadValue.length,
        file: p.files[0],
      });
    }
  };

  const onResponseError = (p: OnResponseErrorContext, toFiles?: UploadFile[]) => {
    if (!mountedRef.current) return;
    if (!p || !p.files || !p.files[0]) return;
    if (toFiles) {
      updateProgress(p, toFiles, 'progress-fail');
    }
    const { response, event, files } = p;
    props.onOneFileFail?.({
      e: event,
      file: files?.[0],
      currentFiles: files,
      failedFiles: files,
      response,
    });
  };

  const onResponseProgress = (p: InnerProgressContext, toFiles: UploadFile[]) => {
    if (!mountedRef.current) return;
    updateProgress(p, toFiles, 'progress');
    props.onProgress?.({
      e: p.event,
      file: p.file,
      currentFiles: p.files,
      percent: p.percent,
      type: p.type,
      XMLHttpRequest: p.XMLHttpRequest,
    });
  };

  // 只有多个上传请求同时触发时才需 onOneFileSuccess
  const onResponseSuccess = (p: SuccessContext, toFiles: UploadFile[]) => {
    if (!mountedRef.current) return;
    if (props.multiple && !props.uploadAllFilesInOneRequest) {
      updateProgress(p, toFiles, 'progress-success');
      props.onOneFileSuccess?.({
        e: p.event,
        file: p.files[0],
        response: p.response,
      });
    }
  };

  function getSizeLimitError(sizeLimitObj: SizeLimitObj) {
    const limit = sizeLimitObj;
    return limit.message
      ? t(limit.message, { sizeLimit: limit.size })
      : `${t(locale.sizeLimitMessage, { sizeLimit: limit.size })} ${limit.unit}`;
  }

  const handleNotAutoUpload = (toFiles: UploadFile[]) => {
    const tmpFiles = props.multiple && !isBatchUpload ? uploadValue.concat(toFiles) : toFiles;
    if (!tmpFiles.length) return;
    setUploadValue(tmpFiles, {
      trigger: 'add',
      index: uploadValue.length,
      file: toFiles[0],
      files: toFiles,
    });
    setToUploadFiles([]);
  };

  const onFileChange = (files: File[]) => {
    if (disabled) return;
    // @ts-ignore
    props.onSelectChange?.([...files], {
      currentSelectedFiles: formatToUploadFile([...files], props.format),
    });
    validateFile({
      uploadValue,
      // @ts-ignore
      files: [...files],
      allowUploadDuplicateFile: props.allowUploadDuplicateFile,
      max: props.multiple ? props.max : 0,
      sizeLimit: props.sizeLimit,
      isBatchUpload,
      autoUpload,
      format: props.format,
      beforeUpload: props.beforeUpload,
      beforeAllFilesUpload: props.beforeAllFilesUpload,
    }).then((args) => {
      if (!mountedRef.current) return;
      // 自定义全文件校验不通过
      if (args.validateResult?.type === 'BEFORE_ALL_FILES_UPLOAD') {
        props.onValidate?.({
          type: 'BEFORE_ALL_FILES_UPLOAD',
          files: args.files,
        });
        return;
      }
      // 文件数量校验不通过
      if (args.lengthOverLimit) {
        props.onValidate?.({
          type: 'FILES_OVER_LENGTH_LIMIT',
          files: args.files,
        });
        if (!args.files.length) return;
      }
      // 过滤相同的文件名
      if (args.hasSameNameFile) {
        props.onValidate?.({
          type: 'FILTER_FILE_SAME_NAME',
          files: args.files,
        });
      }
      // 文件大小校验结果处理（已过滤超出限制的文件）
      if (args.fileValidateList instanceof Array) {
        const { sizeLimitErrors, beforeUploadErrorFiles, toFiles } = getFilesAndErrors(
          args.fileValidateList,
          getSizeLimitError,
        );
        const tmpWaitingFiles = autoUpload ? toFiles : toUploadFiles.concat(toFiles);
        props.onWaitingUploadFilesChange?.({
          files: tmpWaitingFiles,
          trigger: 'validate',
        });
        // 文件大小处理
        if (sizeLimitErrors[0]) {
          setSizeOverLimitMessage(sizeLimitErrors[0].file.response.error);
          props.onValidate?.({
            type: 'FILE_OVER_SIZE_LIMIT',
            files: sizeLimitErrors.map((t) => t.file),
          });
        } else {
          setSizeOverLimitMessage('');
          // 自定义方法 beforeUpload 拦截的文件
          if (beforeUploadErrorFiles.length) {
            props.onValidate?.({
              type: 'CUSTOM_BEFORE_UPLOAD',
              files: beforeUploadErrorFiles,
            });
          }
        }
        // 如果是自动上传
        if (autoUpload) {
          setToUploadFiles(tmpWaitingFiles);
          uploadFiles(tmpWaitingFiles);
        } else {
          handleNotAutoUpload(tmpWaitingFiles);
        }
      }
    });

    // 清空 <input type="file"> 元素的文件，避免出现重复文件无法选择的情况
    inputRef.current.value = null;
  };

  const onNormalFileChange: ChangeEventHandler<HTMLInputElement> = (e) => {
    const fileList = getFileList(e.target.files);
    onFileChange?.(fileList);
  };

  function onDragFileChange(files: File[]) {
    onFileChange?.(files);
  }

  const onPasteFileChange: ClipboardEventHandler<HTMLDivElement> = (e) => {
    // @ts-ignore
    onFileChange?.([...e.clipboardData.files]);
  };

  /**
   * 上传文件。对外暴露方法，修改时需谨慎
   * @param toFiles 本地上传的文件列表
   */
  function uploadFiles(toFiles?: UploadFile[]) {
    if (!mountedRef.current) return;
    const notUploadedFiles = uploadValue.filter((t) => t.status !== 'success');
    const files = toFiles || notUploadedFiles;
    if (!files || !files.length) return;
    setUploading(true);

    // 确保 beforeUpload 完成后再执行上传
    const promises = files.map(async (file) => {
      if (props.beforeUpload) {
        const result = await Promise.resolve(props.beforeUpload(file.raw));
        if (result === false) return Promise.reject(new Error('beforeUpload rejected'));
        return file;
      }
      return Promise.resolve(file);
    });

    Promise.all(promises)
      .then((validFiles) => {
        if (!mountedRef.current) return;
        const filteredFiles = validFiles.filter(Boolean);
        if (!filteredFiles.length) {
          syncUploading();
          return;
        }

        upload({
          action: props.action,
          method: props.method,
          headers: props.headers,
          name: props.name,
          withCredentials: props.withCredentials,
          uploadedFiles: uploadValue,
          toUploadFiles: filteredFiles,
          multiple: props.multiple,
          isBatchUpload,
          autoUpload,
          uploadAllFilesInOneRequest: props.uploadAllFilesInOneRequest,
          useMockProgress: props.useMockProgress,
          data: props.data,
          mockProgressDuration: props.mockProgressDuration,
          requestMethod: props.requestMethod,
          formatRequest: props.formatRequest,
          formatResponse: props.formatResponse,
          onResponseProgress: (p) => onResponseProgress(p, toFiles),
          onResponseSuccess: (p) => onResponseSuccess(p, toFiles),
          onResponseError: (p) => onResponseError(p, toFiles),
          setXhrObject: (xhr) => {
            if (!mountedRef.current) {
              xhr.xhrReq.abort();
              return;
            }
            xhrReq.current.push(xhr);
            const removeRequest = () => {
              xhrReq.current = xhrReq.current.filter((item) => item !== xhr);
            };
            xhr.xhrReq.addEventListener('loadend', removeRequest, {
              once: true,
            });
          },
        }).then(({ status, data, list, failedFiles }) => {
          if (!mountedRef.current) return;
          syncUploading();
          if (status === 'success') {
            setUploadValue([...data.files], {
              trigger: 'add',
              file: data.files[0],
            });
            props.onSuccess?.({
              fileList: data.files,
              currentFiles: files,
              file: files[0],
              results: list?.map((t) => t.data),
              response: data.response || list.map((t) => t.data.response),
              XMLHttpRequest: data.XMLHttpRequest,
            });
          } else if (failedFiles?.[0]) {
            props.onFail?.({
              e: data.event,
              file: failedFiles[0],
              failedFiles,
              currentFiles: files,
              response: data.response,
              XMLHttpRequest: data.XMLHttpRequest,
            });
          }

          if (autoUpload) {
            setToUploadFiles(failedFiles);
            props.onWaitingUploadFilesChange?.({
              files: failedFiles,
              trigger: 'uploaded',
            });
          }
        });
      })
      .catch(() => {
        if (!mountedRef.current) return;
        syncUploading();
      });
  }

  function onRemove(p: UploadRemoveContext) {
    setSizeOverLimitMessage('');
    const changePrams: UploadChangeContext = {
      e: p.e,
      trigger: 'remove',
      index: p.index,
      file: p.file,
    };
    // remove all files for batchUpload
    if (isBatchUpload || !props.multiple) {
      props.onWaitingUploadFilesChange?.({ files: [], trigger: 'remove' });
      setUploadValue([], changePrams);
      setToUploadFiles([]);
      abortRequests();
      setUploading(false);
    } else if (!props.autoUpload) {
      const newUploadValue = uploadValue.filter((_, i) => i !== p.index);
      setUploadValue(newUploadValue, changePrams);
    } else if (p.index < uploadValue.length) {
      // autoUpload 场景下， p.index < uploadValue.length 表示移除已经上传成功的文件；反之表示移除待上传列表文件
      const newUploadValue = uploadValue.filter((_, i) => i !== p.index);
      setUploadValue(newUploadValue, changePrams);
    } else {
      const tmpFiles = [...toUploadFiles];
      tmpFiles.splice(p.index - uploadValue.length, 1);
      // toUploadFiles.current = [...tmpFiles];
      setToUploadFiles([...tmpFiles]);
      props.onWaitingUploadFilesChange?.({
        files: [...tmpFiles],
        trigger: 'remove',
      });
    }
    props.onRemove?.(p);
  }

  const triggerUpload = () => {
    if (disabled || !inputRef.current) return;
    (inputRef.current as HTMLInputElement).click();
  };

  const cancelUpload = (context?: { file?: UploadFile; e?: MouseEvent<HTMLElement> }) => {
    abortRequests();
    setUploading(false);

    // autoUpload do not need to reset to waiting state
    if (autoUpload) {
      setToUploadFiles([]);
    } else {
      setUploadValue(
        uploadValue.map((item) => {
          if (item.status !== 'success') {
            return { ...item, status: 'waiting' };
          }
          return item;
        }),
        { trigger: 'abort' },
      );
    }

    if (context?.file && !autoUpload) {
      onRemove?.({ file: context.file, e: context.e, index: 0 });
    }

    props.onCancelUpload?.();
  };

  // 矫正数据格式为数组
  useEffect(() => {
    if (!Array.isArray(uploadValue)) {
      setUploadValue([], { trigger: 'default' });
    }
    if (Array.isArray(uploadValue) && uploadValue.length === 0 && toUploadFiles.length > 0 && !uploading) {
      setToUploadFiles([]);
      props.onWaitingUploadFilesChange?.({ files: [], trigger: 'remove' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uploadValue]);

  return {
    t,
    locale,
    classPrefix,
    triggerUploadText,
    toUploadFiles,
    uploadValue,
    displayFiles,
    sizeOverLimitMessage,
    uploading,
    tipsClasses,
    errorClasses,
    placeholderClass,
    inputRef,
    disabled,
    xhrReq,
    uploadFilePercent,
    uploadFiles,
    onFileChange,
    onNormalFileChange,
    onDragFileChange,
    onPasteFileChange,
    onRemove,
    triggerUpload,
    cancelUpload,
  };
}
