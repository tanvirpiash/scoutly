"use client";
import { trpcClient, toFormData } from "@/trpc/client";

import type React from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { invalidateQueryAcrossTabs } from "@/lib/invalidate-query";
import { importMediaSchema, importMediaType } from "@/lib/schema/media/import";
import { ImportMediaResponse } from "@/types/api";
import { valibotResolver } from "@hookform/resolvers/valibot";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, LucideLoader2, Upload, X } from "lucide-react";
import { useRef, useState, ViewTransition } from "react";
import { useForm } from "react-hook-form";
import { MdFileUpload } from "react-icons/md";
import { toast } from "sonner";
import { Badge } from "../ui/badge";
import AcknowledgementForm from "./import-acknowledgement";

export default function ImportMediaForm() {
  const queryClient = useQueryClient();
  const [open, onOpenChange] = useState(false);
  const [isSubmitting, setSubmitState] = useState(false);
  const [importMediaRes, setImportMediaRes] = useState<ImportMediaResponse>();
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: mediaImportSampleRes } = useQuery({
    queryKey: ["MediaImportSample"],
    queryFn: () => trpcClient.media.importSample.mutate(),
  });

  const form = useForm<importMediaType>({
    resolver: valibotResolver(importMediaSchema),
    mode: "onChange",
  });

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      form.setValue("file", file);
      await form.trigger("file");

      if (!form.formState.errors.file) {
        setUploadedFiles([file]);
      }
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.currentTarget.files;
    if (files && files.length > 0) {
      const file = files[0];
      form.setValue("file", file);
      await form.trigger("file");

      if (!form.formState.errors.file) {
        setUploadedFiles([file]);
      }
    }
  };

  const removeFile = () => {
    setUploadedFiles([]);
    form.setValue("file", undefined as unknown as File);
    form.clearErrors("file");
  };

  const acknowledgementCallback = async () => {
    if (!invalidateQueryAcrossTabs(["AllMedia"])) {
      queryClient.invalidateQueries({ queryKey: ["AllMedia"] });
    }

    handleClose();
  };

  const handleUpload = (data: importMediaType) => {
    setSubmitState(true);
    trpcClient.media.import.mutate(toFormData(data))
      .then(async (res) => {
        if (!res.status) {
          toast.error(res.message);
          return;
        }
        toast.success(res.message);
        setImportMediaRes(res);
      })
      .catch((error: Error) => {
        console.error(error);
        toast.error(error.message || "Something went wrong. Please try again.");
      })
      .finally(() => {
        setSubmitState(false);
      });
  };

  const handleClose = () => {
    setUploadedFiles([]);
    setImportMediaRes(undefined);
    form.clearErrors();
    form.reset({
      file: undefined as unknown as File,
    });
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogTrigger render={<Button type='button' variant='import' />}>
          <MdFileUpload />
          Import
        </DialogTrigger>
        <DialogContent className='sm:max-w-md'>
          <DialogHeader>
            <DialogTitle>
              Import Media
              {mediaImportSampleRes && (
                <a className='ml-2' href={mediaImportSampleRes?.file_url} target='_blank' rel='noopener noreferrer'>
                  <Badge className='text-xs'>View Sample</Badge>
                </a>
              )}
            </DialogTitle>
            <DialogDescription>Upload a CSV or Excel file. Maximum file size: 20MB</DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleUpload)}>
              <div className='space-y-4'>
                <FormField
                  control={form.control}
                  name='file'
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <div
                          onDragEnter={handleDragEnter}
                          onDragOver={handleDragOver}
                          onDragLeave={handleDragLeave}
                          onDrop={handleDrop}
                          className={`relative rounded-lg border-2 border-dashed transition-colors ${
                            isDragging
                              ? "border-primary bg-primary/5"
                              : form.formState.errors.file
                                ? "border-destructive"
                                : "border-muted-foreground/30 hover:border-muted-foreground/50"
                          }`}
                        >
                          <input
                            ref={fileInputRef}
                            type='file'
                            accept='text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                            onChange={handleFileSelect}
                            className='hidden'
                            aria-label='Upload file'
                          />
                          <div
                            onClick={() => fileInputRef.current?.click()}
                            className='flex flex-col items-center justify-center gap-3 p-8 cursor-pointer'
                          >
                            <Upload className='h-8 w-8 text-muted-foreground' />
                            <div className='text-center'>
                              <p className='font-medium text-foreground'>
                                {isDragging ? "Drop file here" : "Drag & drop file here"}
                              </p>
                              <p className='text-sm text-muted-foreground'>or click to browse</p>
                            </div>
                          </div>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {uploadedFiles.length > 0 && (
                  <div className='space-y-2'>
                    <p className='text-sm font-medium text-foreground'>Selected File</p>
                    <div className='max-h-48 overflow-y-auto space-y-2'>
                      {uploadedFiles.map((file, index) => (
                        <div
                          key={`${file.name}-${index}`}
                          className='flex items-center justify-between rounded-lg bg-muted/50 p-3'
                        >
                          <div className='flex items-center gap-2 min-w-0'>
                            <CheckCircle2 className='h-5 w-5 text-green-600 shrink-0' />
                            <div className='min-w-0'>
                              <p className='text-sm font-medium text-foreground truncate'>{file.name}</p>
                              <p className='text-xs text-muted-foreground'>{(file.size / 1024).toFixed(1)} KB</p>
                            </div>
                          </div>
                          <button
                            onClick={removeFile}
                            className='p-1 hover:bg-muted rounded transition-colors'
                            aria-label={`Remove ${file.name}`}
                          >
                            <X className='h-4 w-4 text-muted-foreground' />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className='flex gap-3 justify-end pt-4'>
                  <Button variant='outline' onClick={handleClose}>
                    Cancel
                  </Button>
                  <Button
                    type='submit'
                    disabled={uploadedFiles.length === 0 || !form.formState.isValid || isSubmitting}
                  >
                    Upload {uploadedFiles.length > 0 && `(${uploadedFiles.length})`}
                    {isSubmitting && <LucideLoader2 className='animate-spin' />}
                  </Button>
                </div>
              </div>
            </form>
          </Form>
          {importMediaRes && (
            <ViewTransition>
              <AcknowledgementForm
                key={JSON.stringify(importMediaRes)}
                acknowledgementCallback={acknowledgementCallback}
                importResult={importMediaRes}
              />
            </ViewTransition>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
