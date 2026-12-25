'use client'
import { useUser } from '@clerk/nextjs'
import React, { useEffect, useState } from 'react'
import { listBudgets, listExpenses } from './actions';
import { toast } from 'sonner';
import CardInfo from './_components/CardInfo'
import BarChartDash from './_components/BarChartDash';
import BudgetItem from './budgets/_components/BudgetItem';
import ExpenseListTable from './expenses/_components/ExpenseListTable';


function Dashboard() {
    const {user} = useUser();
    const [budgetList, setBudgetList] = useState([]);
    const [expensesList , setExpensesList ] = useState([]);

    const [loading, setLoading] = useState(true); 
    
    useEffect(() => {
        if (user) {
            getBudgetList();
            getAllExpenses();
        }
    }, [user]);


    const getAllExpenses = async () => {
        try {
            setExpensesList(await listExpenses());
        } catch {
            toast.error('Unable to load expenses.');
        }
    };

    const getBudgetList = async () => {
        setLoading(true);
        try {
            setBudgetList(await listBudgets());
        } catch {
            toast.error('Unable to load budgets.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className='p-8'>
            <h2 className='font-bold text-3xl' >Hi, {user?.fullName}</h2>
            <p className='text-gray-800'>📊 Visualize Your Finances, Track Every Dollar with Insight! </p>
            <CardInfo budgetList={budgetList} />

            <div className='grid grid-cols-1 md:grid-cols-3 mt-2 gap-2'>
                <div className='md:col-span-2 '>
                    <BarChartDash budgetList={budgetList} />
                    <ExpenseListTable expensesList={expensesList} refreshData={() => { getBudgetList(); getAllExpenses(); }} />
                </div>
                <div >
                    <h2 className='font-bold text-lg '>Latest Budgets</h2>
                    <div className=' grid gap-2 max-h-[650px] overflow-y-auto scroll-smooth scrollbar-hidden' >
                        {budgetList.map((budget,index)=>(
                            <BudgetItem budgets={budget} key={index} />
                        ))}
                    </div>
                </div>
              
            </div>
        </div>
    )
}

export default Dashboard