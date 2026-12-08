"use client";

import { Button } from "@/components/ui/button";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useState } from "react";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ImportRegularPaymentResponse } from "@/types/api";

export default function ImportAcknowledgement({
  importResult,
  acknowledgementCallback,
}: {
  importResult: ImportRegularPaymentResponse;
  acknowledgementCallback: () => void;
}) {
  const [acknowledgementModal, setAcknowledgementState] = useState(true);
  function mediaFileStatushandler() {
    acknowledgementCallback();
    setAcknowledgementState(false);
  }

  return (
    <>
      <AlertDialog open={acknowledgementModal} onOpenChange={setAcknowledgementState}>
        <AlertDialogContent className='w-full sm:max-w-max'>
          <AlertDialogHeader>
            <AlertDialogTitle>Import File Status</AlertDialogTitle>
            <AlertDialogDescription render={<div key={JSON.stringify(importResult)} />}>
              <p className='mb-2 text-base font-medium text-success'>Accepted Rows: {importResult.success_count}</p>
              <p className='mb-2 text-base font-medium text-danger'>Rejected Rows: ({importResult.failed_count})</p>
              <div className='max-h-96 max-w-full overflow-auto'>
                <Table className=''>
                  <TableHeader className='sticky top-0'>
                    <TableRow>
                      <TableHead className='w-[100px]'>Rows No. </TableHead>
                      <TableHead>Row Data</TableHead>
                      <TableHead>Rejection Reason</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {importResult.failed_rows.map((failedRow, index) => (
                      <TableRow className='text-foreground' key={`${failedRow.row}-${index}`}>
                        <TableCell className='font-medium'>{failedRow.row}</TableCell>
                        <TableCell className='align-top'>
                          <ul className='my-6 ml-6 list-disc [&>li]:mt-2'>
                            {Object.entries(failedRow.values).map(([failedKey, failedValues], index) => (
                              <li key={`${typeof failedValues}-${index}`}>
                                <span className='uppercase font-bold text-xs'>{failedKey}: </span>
                                {`${failedValues}`}
                              </li>
                            ))}
                          </ul>
                        </TableCell>
                        <TableCell className='align-top'>
                          <ul className='my-6 ml-6 list-disc [&>li]:mt-2'>
                            {Object.values(failedRow.errors).map((error, index) => (
                              <li key={`${typeof error}-${index}`}>{error[0]}</li>
                            ))}
                          </ul>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button type='button' variant='default' onClick={mediaFileStatushandler}>
              Acknowledge
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
