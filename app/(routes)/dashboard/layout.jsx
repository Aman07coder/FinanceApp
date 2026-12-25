"use client"
import React, { useEffect } from 'react'
import SideNav from './_components/SideNav'
import DashboardHeader from './_components/DashboardHeader'
import { useUser } from '@clerk/nextjs'
import { listBudgets } from './actions';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation'

function DashboardLayout({children}) {

    const router = useRouter();

    const {user} = useUser();

    useEffect (()=>{
        user&&checkUserBudgets();
    },[user])

    const checkUserBudgets = async() =>{
        try {
            const result = await listBudgets();
            if (result.length === 0) router.replace('/dashboard/budgets');
        } catch {
            toast.error('Unable to load budgets.');
        }
    }
    
  return (
    <div>
        <div className='fixed md:w-64 hidden md:block'>
            <SideNav />
        </div>
        <div className='md:ml-64'>
            <DashboardHeader />
            {children}
        </div>
    </div>
  )
}

export default DashboardLayout