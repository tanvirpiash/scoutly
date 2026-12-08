"use client";
import { trpcClient } from "@/trpc/client";
import { TbCoinTaka, TbMoodEmpty } from "react-icons/tb";
import { FaRegUserCircle } from "react-icons/fa";
import { HiOutlineBriefcase } from "react-icons/hi2";
import { useQuery } from "@tanstack/react-query";
import { Empty, EmptyContent, EmptyDescription } from "../ui/empty";
import { Loader } from "lucide-react";

const ClientPaymentDashboard = () => {
  const { data, isFetching } = useQuery({
    queryKey: ["DashboardData"],
    queryFn: () => trpcClient.dashboard.summary.query(),
  });

  if (isFetching) {
    return (
      <Empty>
        <EmptyContent>
          <Loader className="animate-spin" size={48} />
          <EmptyDescription>Loading...</EmptyDescription>
        </EmptyContent>
      </Empty>
    );
  }

  if (!data) {
    return (
      <Empty>
        <EmptyContent>
          <TbMoodEmpty size={48} />
          <EmptyDescription>No Dashboard Data Found!</EmptyDescription>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Number of Media Card */}
          <div className="bg-white rounded-lg p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 uppercase mb-2 font-medium">Number of Media</p>
                <p className="text-4xl font-bold text-gray-900">{data?.data?.total_media}</p>
              </div>
              <div className="w-14 h-14 bg-cyan-50 rounded-full flex items-center justify-center">
                <FaRegUserCircle size={36} color="oklch(78.9% 0.154 211.53)" />
              </div>
            </div>
          </div>

          {/* Number of Total Lead Card */}
          <div className="bg-white rounded-lg p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 uppercase mb-2 font-medium">Number of Total Leads</p>
                <p className="text-4xl font-bold text-gray-900">{data?.data?.total_leads}</p>
              </div>
              <div className="w-14 h-14 bg-cyan-50 rounded-full flex items-center justify-center">
                <HiOutlineBriefcase color="oklch(78.9% 0.154 211.53)" size={36} />
              </div>
            </div>
          </div>
        </div>

        {/* Amounts Section */}
        <div className="bg-white rounded-lg p-4 shadow-sm">
          <p className="text-sm font-semibold text-gray-700 mb-4">Amounts</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Payable This Month */}
            <div className="bg-white rounded-lg p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 uppercase mb-2 font-medium">Total Payable</p>
                  <p className="text-2xl font-bold text-gray-900">{data?.data?.total_payable}</p>
                </div>
                <div className="w-12 h-12 bg-cyan-50 rounded-full flex items-center justify-center">
                  <TbCoinTaka color="oklch(78.9% 0.154 211.53)" size={36} />
                </div>
              </div>
            </div>

            {/* Already Spent */}
            <div className="bg-white rounded-lg p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 uppercase mb-2 font-medium">Already Paid</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {data?.data?.already_spent ? data?.data?.already_spent : "0.00"}
                  </p>
                </div>
                <div className="w-12 h-12 bg-cyan-50 rounded-full flex items-center justify-center">
                  <TbCoinTaka color="oklch(78.9% 0.154 211.53)" size={36} />
                </div>
              </div>
            </div>

            {/* Cumulative Bonus to be Paid */}
            <div className="bg-white rounded-lg p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 uppercase mb-2 font-medium">Cumulative Bonus to be Paid</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {data?.data?.cumulative_bonus ? data?.data?.cumulative_bonus : "0.00"}
                  </p>
                </div>
                <div className="w-12 h-12 bg-cyan-50 rounded-full flex items-center justify-center">
                  <TbCoinTaka color="oklch(78.9% 0.154 211.53)" size={36} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Leads Chart Section */}
        <div className="bg-white rounded-lg p-6 shadow-sm">
          <div className="mb-6">
            <h3 className="text-base font-semibold text-gray-900">NUMBER OF TOTAL LEADS ({data?.data?.total_leads})</h3>
            <p className="text-sm text-gray-500 mt-1 font-medium">All Lead Information</p>
          </div>

          <div className="space-y-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-700">Number of Pending Leads</span>
                <span className="text-sm font-semibold text-gray-900">{data?.data?.pending_leads}</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2">
                <div
                  className="bg-cyan-400 h-2 rounded-full transition-all duration-300"
                  style={{
                    width: `${
                      (Number(data.data.pending_leads) /
                        Math.max(
                          Number(data.data.pending_leads),
                          Number(data.data.verified_leads),
                          Number(data.data.rejected_leads),
                          Number(data.data.won_leads),
                          Number(data.data.lost_leads),
                        )) *
                      100
                    }%`,
                  }}
                ></div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-700">Number of Verified Leads</span>
                <span className="text-sm font-semibold text-gray-900">{data?.data?.verified_leads}</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2">
                <div
                  className="bg-cyan-400 h-2 rounded-full transition-all duration-300"
                  style={{
                    width: `${
                      (Number(data.data.verified_leads) /
                        Math.max(
                          Number(data.data.pending_leads),
                          Number(data.data.verified_leads),
                          Number(data.data.rejected_leads),
                          Number(data.data.won_leads),
                          Number(data.data.lost_leads),
                        )) *
                      100
                    }%`,
                  }}
                ></div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-700">Number of Rejected Leads</span>
                <span className="text-sm font-semibold text-gray-900">{data?.data?.rejected_leads}</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2">
                <div
                  className="bg-cyan-400 h-2 rounded-full transition-all duration-300"
                  style={{
                    width: `${
                      (Number(data.data.rejected_leads) /
                        Math.max(
                          Number(data.data.pending_leads),
                          Number(data.data.verified_leads),
                          Number(data.data.rejected_leads),
                          Number(data.data.won_leads),
                          Number(data.data.lost_leads),
                        )) *
                      100
                    }%`,
                  }}
                ></div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-700">Number of Won Leads</span>
                <span className="text-sm font-semibold text-gray-900">{data?.data?.won_leads}</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2">
                <div
                  className="bg-cyan-400 h-2 rounded-full transition-all duration-300"
                  style={{
                    width: `${
                      (Number(data.data.won_leads) /
                        Math.max(
                          Number(data.data.pending_leads),
                          Number(data.data.verified_leads),
                          Number(data.data.rejected_leads),
                          Number(data.data.won_leads),
                          Number(data.data.lost_leads),
                        )) *
                      100
                    }%`,
                  }}
                ></div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-700">Number of Lost Leads</span>
                <span className="text-sm font-semibold text-gray-900">{data?.data?.lost_leads}</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2">
                <div
                  className="bg-cyan-400 h-2 rounded-full transition-all duration-300"
                  style={{
                    width: `${
                      (Number(data.data.lost_leads) /
                        Math.max(
                          Number(data.data.pending_leads),
                          Number(data.data.verified_leads),
                          Number(data.data.rejected_leads),
                          Number(data.data.won_leads),
                          Number(data.data.lost_leads),
                        )) *
                      100
                    }%`,
                  }}
                ></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClientPaymentDashboard;
