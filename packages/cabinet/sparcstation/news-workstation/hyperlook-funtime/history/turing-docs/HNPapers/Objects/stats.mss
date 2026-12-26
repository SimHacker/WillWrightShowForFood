.nr PS 11
.nr VS 15
.nr PD 24
.nr PO 1.2i
.EQ
delim $$
gsize 12
.EN
.RP
.TL
\s+2Constructing Decision Trees in Noisy Domains\s-2
.AU
\s+2Tim Niblett\s-2\(dg
.AI
\s+2The Turing Institute
University of Strathclyde\s-2
.FS
\(dgAddress for correspondence: \fIThe Turing Institute,
George House, 36 North Hanover St., GLASGOW G1 2AD\fP.
.FE
.AB
.nr VS 13
.LP
The ID3 algorithm, originally developed by Ross Quinlan,
and its derivatives have formed the basis for several practical
learning systems.
The original algorithm was developed to solve problems in the domain
of chess endgames,
where there is no noise or uncertainty.
The work of Kononenko and Bratko, and of Quinlan himself
has shown that the ID3 algorithm performs poorly in noisy domains.
Both the accuracy and the compactness - hence explanatory power
of the induced rules can be severely degraded.
.LP
This paper discusses methods that have been developed to
deal with the problem of noise, based on the original ID3 algorithm.
.nr VS 15
.AE
.NH 1
INTRODUCTION
.LP
Since its introduction by Quinlan (Quinlan, 1979) the ID3 algorithm and its
derivatives (ACLS,  Niblett and Paterson, 1982),
Structured Induction (Shapiro and Niblett, 1982),
Assistant (Kononenko et al, 1984))
has been used as the basis for many practical learning systems.
.LP
The original algorithm was developed to solve problems in the domain of
chess endgames, 
where no noise or uncertainty is inherent.
Many,
if not most,
domains to which expert systems can be applied contain noise or uncertainty.
.LP
Both Quinlan (1983) and Kononenko et al. (1984) have developed versions of ID3
which attempt to deal with noisy domains.
These approaches prune the decision tree as it is being constructed.
Independent work, described in (Breiman et al, 1986), uses a different approach
based on the idea of post-pruning a decision tree after it has been
constructed.
Their approach involves finding a trade-off between the
complexity of the decision
tree and estimates of the classification error of the tree.
Quinlan (1986) has constructed a system (C4) that uses a modification of this
technique.
More recently Niblett and Bratko (1986) have proposed a different method for
post-pruning that attempts to minimise classification error without 
considering the complexity of the tree.
.LP
We shall discuss these approaches
and suggest some possible new alternatives.
.NH 2
Outline of paper
.LP
Section 2 describes the original ID3 algorithm
and explains why its performance deteriorates in the presence of noise.
Approaches to noise handling that involve pruning of the decision tree as
it is being constructed are discussed and criticised.
.LP
Section 3 considers approaches
where the basic ID3 algorithm is allowed to run to termination
and the resulting tree is then pruned.
Three approaches that have been considered in the literature
are discussed and various alternatives considered.
.LP
In section 4 the different approaches are discussed
and we consider alternatives that might be useful.
.NH 1
ID3 AND CONSTRUCTION-TIME PRUNING
.LP
The ID3 algorithm produces classification rules in the form of
decision trees. 
The basic aim of the system is to construct a rule for classifying
objects in some domain of interest from a presentation of examples
in a
.I
training set
.R
whose classes are given.
The hope is that rules constructed in this manner will perform well
when asked to classify further previously unseen examples.
.LP
For the sake of convenience we shall assume in what follows that there
are two classes in which objects may fall, $c$ and $c bar$.
Each example presented to the learning system is characterized by
a set of
attribute values,
together with a class value ($c$ or $c bar$).
Each attribute $a sub i$ can take one of a finite number
of values $v sub i1 , ... , v sub {in sub i}$.
A
.I
decision tree
.R
has on each interior node a test of an attribute $a sub j$ with one
subtree for each value the attribute may take
($v sub j1 , ... , v sub {j n sub j}$).
Leaves of the decision tree are labelled with a single class value,
which signals the outcome of the classification rule.
.LP
ID3 constructs a decision tree recursively from a set of examples $E$,
according to the following algorithm:
.IP (1)
Set the current examples $C$ to $E$
.IP (2)
If $C$ satisfies the termination condition $TE(C)$ halt
.IP (3)
For each attribute $a sub i$ determine the value of the
(real) function IDM($C, a sub i$).
With the attribute $a sub j$ that has the largest value of this function
divide the set $C$ into subsets by attribute values
($v sub j1 , ... , v sub jn sub j$).
For each such subset of examples $E sub k , (k <= n sub j )$ recursively
re-enter at step (1) with $E$ set to $E sub k$.
Set the subtrees of the current node to be the subtrees thus produced.
.LP
Notice that this procedure relies on a termination condition $TE$
and an "evaluation function" $IDM$.
The termination condition for ID3 is simply that all the examples
have the same class.
The evaluation function is an information-theoretic measure based on
the entropy of the set $E$.
Let $E$ be composed of $n sub 1$ examples with class $c$ and $n sub 2$
examples with class $c bar$.
The entropy of the distribution is
$-(p sub 1 roman ln p sub 1 ~ +~ p sub 2 roman ln p sub 2 )$,
where $p sub 1 ~ = ~ {n sub 1 } / {( n sub 1 + n sub 2 )}$ etc.
Now we can estimate the decrease in entropy by subtracting this figure
from the expected value of the entropy after splitting by the chosen
attribute.
We will generalize to $k$ classes and $l$ attribute values, and
call the number of examples in the $i$th class with the $j$ value
of the attribute $n sub ij$;
similarly, call the probability of an example falling into the $i$th class
with  the $j$th attribute value $p sub ij$ and the probability of
an example falling into the $i$th class $p sub i$.
The entropy decrease then simplifies as follows:
.br
Entropy before:
.EQ
- sum from i p sub {i} roman ln p sub {i}
.EN
.br
Expected entropy after:
.EQ
- sum from i p sub {i} sum from j p sub ij / p sub {i} roman ln ( p sub ij / p sub {i} )
.EN
.EQ
=~ - sum from ij p sub ij roman ln p sub ij ~ +~ sum from i p sub {i} roman ln p sub {i}
.EN
Difference:
.EQ
=~ - sum from ij p sub ij roman ln p sub ij ~ +~ 2 . sum from i p sub {i} roman ln p sub {i}
.EN
.sp
The second term here can be ignored when comparing attributes for a given
set of examples as it is constant.  
.LP
We have chosen to present the algorithm in this rather cumbersome way
because all the variants of the algorithm we shall consider are different
in respect of the termination criterion and evaluation function.
.LP
One variation of the basic algorithm 
produces only binary splits at each node.
It does this by considering all possible divisions of the
attribute values into 2 sets,
and then computes the entropy measure ($IDM$) for a split
of one set against the other.
Work with Assistant (Kononenko et al. 1984) has shown that
binary splitting in this way improves the classificational accuracy of
the induced trees.
It should be noted, however, that Assistant uses a heuristic
approach to the problem of finding the optimal binary split,
rather than the complete search used in our tests.
This and other improvements to the basic ID3 algorithm that have been
introduced will be ignored in the discussion that follows.
Such changes and improvements do not materially effect our
argument or conclusions.
.LP
When there is noise,
arising from errors in the description of attributes or classes,
or some inherent uncertainty in the domain these functions are not
adequate.
It may be the case, for example, that two examples share the same attribute
values and have different class values.
Clearly, no rule can correctly classify these examples.
In this case modifications must be made to the original algorithm to
allow termination of the search for decision rules.
.LP
Even with this modification there is the further problem
that if there is noise in the value of attributes or classes
due to measurement inaccuracies or a domain that can only be described
in statistical terms in relation to the given attributes
the basic algorithm tends to overfit the data.
This leads to decision trees that are much larger than necessary
and which do not classify as accurately as smaller trees.
From now on we shall be discussing modifications that allow us to
classify successfully in the presence of noise.
In this section we consider approaches that involve altering the termination
condition $TE$.
.NH 2
Breiman's approach to pruning.
.LP
Breiman et al's
approach to pruning, which they considered to be unsatisfactory,
is based on the evaluation function $IDM$.  
Given a set of examples $C$, if for each attribute $a sub i$ the 
measure $IDM(C, a sub i )$ is less than some threshold $beta$ search
terminates at that node and the class returned by the
decision tree is the most frequent 
class occurring in $C$.
The threshold $beta$ can be chosen arbitrarily.
.NH 2
Quinlan's approach to pruning
.LP
Quinlan (1983) investigated the problem of learning from noisy data
with the ID3 algorithm.
His algorithm leaves unchanged the evaluation function and
substitutes a new termination criterion based on a $chi sup 2$
test.
Consider a set $E$ consisting of $n$ examples.
For any attribute $a$ with attribute values
$v sub 1 , ..., v sub m$ we consider the null hypothesis that
the sub-populations of examples created when we split $E$
are drawn from the same population as $E$.
To test the null hypothesis consider the number of examples $n sub ij$
with class $c sub i$ 
and attribute value $v sub j$.
The expected number of examples $e sub ij$ under the null hypothesis is
$( sum from j n sub ij times sum from i n sub ij ) / n$.
The statistic $sum from ij {{(n sub ij - e sub ij)} sup 2} / {e sub ij}$
is approximately chi-squared with $n-1$ degrees of freedom.
Quinlan's termination criterion is to halt if no attribute has a value
for this statistic that is significant at the 99% level
(the choice of 99% as the significance level is arbitrary).
.LP
There is one drawback with this method of termination,
which is that the above statistic is not distributed like $chi sup 2$
when the $e sub ij$ are small.
This could be serious when we are dealing with small training sets
(Quinlan used a set of several hundred)
and means that the technique may well be inapplicable when smaller
training sets are used, or when the distribution of class values
among examples is very uneven.
We discuss a solution to this problem below.
.NH 3
An exact test for significance
.LP
We now present a significance test for the same
null hypothesis considered by Quinlan.
This test is exact and can be used for any sized data.
This test is originally due to R. Fisher.
We shall describe the test and show that in the limit,
as the number of test examples goes to infinity,
the numerical value obtained for the probabilities considered
tends towards the information theoretic criterion described above.
.LP
In the following we shall be concerned with problems 
having 2-valued attributes
and two classes.
This leads to a $2 times 2$ contingency table when evaluating
attributes.
.LP
As we have seen the drawback of Quinlan's approach to noise estimation
is that the statistic he uses
($ sum from ij {{(O sub ij -E sub ij )} sup 2 } / (E sub {ij})$) is not
distributed like $chi sup 2$ when the $E sub ij$ are small.
Unfortunately, this situation arises all the time when a tree is being
created.
In the $2 times 2$ case we can calculate exactly the probability that
the $chi sup 2$ test is trying to estimate.
Consider the following $2 times 2$ table.
.EQ
gsize +4p
.EN
.ne 12
.sp
.TS
center doublebox;
cfB s s
c l l
l | l l
l | l l.
.vs +4p
.ps +4p
Table
=
	$c sub 1$	$c sub 2$
	_	_
$v sub 1$	$n sub 11$	$n sub 12$
$v sub 2$	$n sub 21$	$n sub 22$
.vs -4p
.ps -4p
.TE
.EQ
gsize -4p
.EN
.sp
We consider the marginal totals to be fixed and ask,
.I
what is the probability of getting such an extreme distribution by chance
given the null hypothesis that
$p(c sub i | v sub 1 ) ~=~ p(c sub i | v sub 2 ) $?.
.R
.LP
We can calculate the exact probability of observing the above totals,
when the 4 marginal totals are regarded as fixed.
It is:
.EQ
define aa '{ n sub 11}'
define dd '{n sub 22}'
define cc '{ n sub 21}'
define bb '{ n sub 12}'
p~ = ~ { ( pile {{ aa + cc } above  aa })
( pile {{ bb + dd } above  bb } ) } over
{( pile {n above { aa + bb}} ) }
.EN
This simplifies to:
.EQ
p~ =~ { ( aa + bb )! ( cc + dd )! ( aa + cc )! ( bb + dd )! } over
      { n! aa ! bb ! cc ! dd ! }
.EN
.sp
To calculate the probability of this distribution or one
more extreme we also need to calculate the probabilities of
more extreme distributions.
Consider Table 1 again.
Let us assume,
without loss of generality,
that $n sub 11$ is the largest entry.
More extreme tables will be those with entries
.EQ
left [ matrix {
  ccol { {n sub 11 + k} above { n sub 21 - k} }
  ccol { {n sub 12 - k} above { n sub 22 + k} }
} right ]
.EN
where $k$ is a positive integer,
and no entry is negative.
The sum of the probabilities of all such tables is
equal to the probability of this or a more extreme result.
This probability is the one estimated by the $chi sup 2$ test.
.LP
It is perfectly practical to implement this test for values of $n$
up to about 150,
and we have done this.
To use the computed value in deciding termination of the tree expansion inside
ID3 we merely agree to terminate search when the probability is greater
than 0.05 (for a 95% confidence limit).
.NH 2
Assistant's pruning technique
.LP
The Assistant program (Kononenko et al 1984)
uses yet another pruning technique to decide
when to terminate search.
The technique used is a form of cross validation.
Each example at a node $N$ is removed in turn and the best attribute $A$ on
which to split is determined from the remaining examples in the
normal way. 
The example removed is then classified by assuming that the tree 
has been extended one step by splitting on $A$ and classifying the
example by the majority class of the appropriate leaf.
.LP
When this process has been repeated for each example the number of
classification errors is compared with the number of errors obtained
by terminating at node $N$ and classifying by the majority
class.  If the number of errors is more than the number at node $N$
then node $N$ is terminal.
.LP
This classification technique has worked well in practice,
although as we see below the results are not as reliable as those
obtained from post-pruning.
.NH 2
Drawbacks with pruning
.LP
The above pruning techniques use some criterion to terminate search.
The problem common to all these approaches is that whatever the
criterion the decision to terminate search is being made
on local information alone.
Although there may be no good splits available at some node $N$,
it may well be the case that descendant nodes of $N$ may have
very good splits available.
.LP
Faced with this problem methods have been developed that allow
global information to be used when pruning.
These methods all involve "post-pruning" decision trees and work
in two stages.
.IP (1)
Grow a tree that is too large.  
The termination criterion $TE$ of the original ID3 algorithm need only
be modified to ensure termination when two examples with identical attributes
have different classes.
.IP (2)
Prune the derived tree, so that an "optimal" tree is produced.
.LP
The next section considers such post-pruning techniques.
.NH 1
POST-PRUNING TECHNIQUES
.LP
The two main problems in post-pruning are deciding which of the
possible pruned trees to consider, and estimation of  the
classification errors of these trees.  
We shall call the estimated error of a node based on the proportion
of examples at the node misclassified if the majority class is chosen
the \fIresubstitution estimate\fP for the node.
It should be noted 
that the resubstitution estimate cannot be directly used to prune decision
trees as the largest tree is chosen as the one with
minimal classification error.
These issues are discussed as we consider the various approaches that
have been taken.
.NH 2
Breiman et al's post pruning
.LP
Breiman et al select candidate pruned trees using a technique they
call \f	minimal cost-complexity pruning\fP.
For any subtree $T'$ of a tree $T$, rooted at $T$ the complexity $c(T')$ of 
$T'$ is defined to be the number of terminal nodes in
$T'$.  If $alpha >= 0$ is a real number (called the complexity parameter),
then the cost-complexity measure $R sub alpha (T')~ =~ R(T') + c(T')$
where $R(T')$ is the estimated error of the tree, based on the resubstitution
estimates of the terminal nodes.
.LP
For each value of $alpha$ there is a subtree $T sub alpha$ of $T$ that
minimises $R sub alpha (T')$ where $T'$ is a subtree of $T$.
Although $alpha$ runs through a continuum of values, there are only a
finite number of different trees which minimise $R sub alpha (T)$.
These trees are the candidates Breiman et al consider for pruning.
We shall refer to the  $alpha$-optimal trees of $T$ as 
$T sub 1 ~ (=T)~, ..., ~ T sub n$ where $n$ depends on $T$.
Breiman describes an efficient algorithm for determining the $alpha$-optimal
subtrees of a tree $T$.
.LP
Breiman uses two techniques to determine the error rates of the
pruned trees.  The first and most straightforward involves the use
of an independent test sample.
The training set of examples is split randomly into two subsets.
The first subset is used to generate the large tree $T$,
the second subset is used to get error estimates for the nodes of $T$.
The error at any node is the proportion of misclassified examples
in the second subset.
With these error estimates it is possible to choose a tree $T sub i$
from $T sub 1 , ... , T sub n$ that minimises classification errors
on the second subset of examples.
.LP
This technique of using an independent test sample is appropriate only
when the training set is sufficiently large, 
usually on the order of several thousand.
Breiman suggests an alternative, which is more parsimonious with
the data. 
This is a cross-validation technique. It has the disadvantage of being
computationally expensive.
The training set $E$ of examples is split into $k$ randomly chosen subsets
($V sub 1 , ... , V sub k$)
of approximately equal size.  Typically, $k$ will be about 10.
Let $W sub i$ be $E$ minus the set $V sub i$ for $i epsilon [1..k]$.
Unpruned trees are grown for $E$ and each $W sub i$.
For each tree the $alpha$-optimal pruned trees are generated.
The estimation that now takes place depends on the assumption that
the error of the $alpha$ optimal tree generated from $E$, the
entire set of examples, for some given $alpha$
will be close to the errors of the 
$alpha$-optimal trees generated from the $W sub i$.
For a fixed $alpha$ we can estimate the error of the $alpha$-optimal
tree generated from $W sub i$ by passing the set of examples $V sub i$
through this tree (by construction $V sub i$ and $W sub i$ are disjoint).
Since each case in $E$ occurs in one and only one $V sub i$,
we can add
the errors occurring in the different $V sub i$ to get an overall error
for $E$ (with $alpha$ fixed).  
The error rate for the $alpha$-optimal trees $T sub 1 , .... , T sub n$
generated by set $E$ can now be estimated.
Each $T sub i$ is the $alpha$-optimal tree for $alpha sub i <= alpha < 
alpha sub i+1 $.
Let $alpha ' sub i = sqrt (a sub {i} , a sub {i+1} )$
and estimate the examples in error for $T sub i$ as the sum of examples
at error from the $alpha '$-optimal trees generated  from the $W sub j$
when the $V sub j$ are classified.
.LP
This technique requires computation roughly proportional to $k$,
the number of subsets into which the original example set $E$ is split.
It is important that $k$ be fairly large,
since the subsidiary trees are
generated on a fraction $(k-1)/k$ of the original data, and the smaller
this fraction the less likely it is that the subsidiary error
estimates will be correct.
.NH 2
Quinlan's post-pruning
.LP
More recently Quinlan (Quinlan et al 1986) and colleagues have
investigated the post-pruning of already formed decision trees
using an optimisation criterion that offsets
the complexity of the tree against its observed classificational
accuracy on the training examples.
He does not attempt an estimate of the error rate of pruned trees
other than the resubstitution estimates.
.LP
Quinlan defines the complexity of a tree $T$ to be average path length
from the root of $T$ to the leaves of $T$.
The estimated classification error
of a subtree $S$ of $T$ is based directly on the resubstitution error
estimates.
If $S$ were replaced by a leaf with majority-class classification the
error estimate of the leaf will be at least as great as the error
of $S$.
The pruning procedure proceeds in stages.
At each stage each subtree $S$ of the tree to be pruned, $T$ say,
is assigned a numerical measure which is the ration of the increase in
error estimate if $S$ is substituted by a leaf to the complexity of $S$.
If this ratio is significantly worse than the ration for all other 
subtrees $S$ is replaced by a leaf.
.LP
The advantage of this pruning procedure over that of Breiman et al
is that it is computationally efficient and uses all the information
in the training data. 
Breiman's test-sample procedure is efficient but does not use all the
data, while the cross-validation technique makes efficient use of
data but is computationally expensive.
The drawback of this approach is that the final tree is a compromise
between complexity and classificational accuracy.
The procedure does not attempt to maximise classificational accuracy.
.NH 2
Niblett and Bratko's pruning
.LP
A computationally efficient alternative to the above approaches
has been suggested by Niblett and Bratko (1986).
This approach uses a different estimate of error to the resubstitution
estimate previously discussed.
.LP
Let us consider the error at node $N$ of some decision tree $T$.
We assume that we have two classes $c$ and $c bar$ with probabilities
of occurrence $p sub c$ and $p sub c bar$ ($=1-p sub c$).
We observe $n$ examples,
$n sub c$ of which fall into class $c$.
We can assume without loss of generality that $n sub c ~>=~ n sub c bar$.
What is the expected error in assigning a new example to class $c$?.
We shall write $pd(A|B)$ for the probability density function of $A$
given $B$.
The expected error rate =
.EQ
int from 0 to 1 (1-x)pd(p sub c = x | n sub c )dx
.EN
.EQ
=~ int from 0 to 1 
{(1-x)p(n sub c | p sub c = x)pd(p sub c = x)} over
{int from 0 to 1 d(n sub c | p sub c = x)pd(p sub c = x) dx} dx
.EN
We assume that we have a prior distribution for $p sub c$ so that
$pd(p sub c = x) = 1$
.EQ (I)
=~ {int from 0 to 1 (1-x)p(n sub c | p sub c = x) dx} over
{int from 0 to 1 p(n sub c | p sub c = x) dx}
.EN
Now $p(n sub c | p sub c = x)$ $=$
$ n! over {n sub c ! (1-n sub c ) !} x sup {n sub c} (1-x) sup {n - n sub c}$.
So the previous equation (I) reduces to
.EQ
{int from 0 to 1 (1-x)x sup {n sub c} (1-x) sup {n - n sub c} dx} over
{int from 0 to 1 x sup {n sub c} (1-x) sup {n - n sub c} dx}
.EN
.EQ (II)
=~ {sum from {i=0} to {n-n sub c + 1}
{ {(-1) sup i  ( pile {{n - n sub c + 1} above i}  ) } over
{n sub c + i + 2 } } } over
{sum from {i=0} to {n-n sub c} 
{(-1) sup i  ( pile{{n - n sub c} above i}  )} over
{n sub c + i + 1}}
.EN
We get this sum since
.EQ
int from 0 to 1 x sup m ~(1-x) sup n dx~=~
int from 0 to 1 ~sum from {i=0} to n ~  ( pile {n above i}  )
(-1) sup i x sup {m+i} ~=~
sum from {i=0} to n (-1) sup i ( pile {n above i}  )
int from 0 to 1 x sup {m+i} dx ~=~
sum from {i=0} to n {(-1) sup i ( pile { n above i}  )} over {m+i+1}
.EN
The expression of equation (II) above can be simplified by observing
that
.EQ
sum from {i=0} to n { (-1) sup i ( pile { n above i } ) } over
{ alpha + i } ~ = ~ { n ! } over { prod from {i=0} to n {( alpha + i ) } }
.EN
Equation (II) then simplifies to ${( n - n sub c + 1 )} / {( n + 2 )}$,
and can be used as the basis of a simple test to determine whether to
prune or not (discussed below).
Donald Michie has pointed out that this is a generalization of
Laplace's law of succession,
which states that if an event of
unknown probability occurs $n$ times running, the best estimate
of the probability of its occurrence at the $n+1$st trial is
$ (n+1)/(n+2)$.
.sp
.NH 3
Estimation in the general case
.LP
The above result can be extended to the case where there are multiple
classes.
In this case if there are $k$ classes and the prior distribution
for each class is uniform (with constant value $1 / k$),
then the expected error assuming that $n sub c$ examples from $n$
are observed with class $c$ is $( n - n sub c + k - 1 ) / ( n + k )$.
.LP
One possible drawback with this approach is that it may not
be appropriate to use the uniform prior distribution,
since the examples at an interior node in the tree have been selected
from a biased population.
We can evaluate this effect by considering the chance that a given 
example at a specified node in a decision tree will be 'selected'
to go down a branch, corresponding to a particular attribute value.
We will assume that the attribute in question has only 2 values,
although the extension to multiple values is straightforward.
Let the event that an example has class $c$ be denoted by $c$,
and that it is 'selected' by an attribute value be $s$.
The prior distribution of classes over examples is given by the
above equation (II) for the examples at some node $Node$.
Let the number of examples at node $Node$ be  $R$,
$r$ of which have class $c$.
Let the number of examples that are selected by the attribute value
be $N$, $n$ of which have class $c$
Then the following holds:
.EQ L
p(c) ~ =~ mark ( r + 1 ) / ( R + k )
.EN
.EQ L
p(c bar ) ~ =~ mark ( R - r + k - 1 ) / ( R + k )
.EN 
.EQ L
p(s|c)~ = ~ lineup ( n + 1 ) / ( r + 2 )
.EN
.EQ L
p(s| c bar )~ =~ lineup ( N -n + 1) / ( R - r + 2)
.EN
.EQ L
p(c.s)~ =~ lineup p(s|c)p(c)
.EN
.EQ L
p( c bar . s)~ =~ lineup p(s| c bar ) p ( c bar )
.EN
.EQ L
p(c | s ) ~ = ~ lineup (n+1)(r+1)/{(n+1)(r+1) + 
		{ (r+2)(N-n+1)(R-r+k-1) } over { R-r+2 } }
.EN
.LP
This approximates to $(n+1) / (N+2)$ as $r$ and $R$ tend to infinity,
which is the previous result (equation II).
.sp
.NH 3
Using the error estimates for pruning
.LP
Pruning is performed by
using ID3 to create a complete tree and then prune the entire tree,
getting an upper subtree with the same root, but optimal in classificational
power with respect to the above error estimate.
The algorithm used is defined by procedure $prunetree(Tree,~ Error)$,
where $Tree$ is the tree to be pruned and $Error$ is the error value
returned.
.KS
.sp
Procedure $prunetree$
.sp
.IP (1)
Set $N$ to be the root of $Tree$
.IP (2)
Calculate the error $E$ of $N$
.IP (3)
If $N$ is a leaf return pruned $Tree$ = $N$ and $Error$ = $E$
.IP (4)
For each subtree rooted at $N$ apply $prunetree$ to
get a pruned subtree and an error estimate.
Calculate the expected error $Es$ if we split at $N$ and use
the subtrees to classify (based on the error estimate for the subtrees).
.IP (5)
If $Es$ is greater than $E$ let pruned $Tree$ = $N$ and $Error$ = $E$.
Otherwise let pruned $Tree$ = the tree rooted at $N$ with subtrees being
the pruned subtrees from step (4). Let $Error$ = $Es$.
.sp
.KE
.NH 1
DISCUSSION
.LP
All the techniques for pruning have been implemented with some success.
At present no full-scale comparison has been performed between the various
methods.
Before discussing pruning techniques in a more general context we shall
summarise comparisons that have been done between the
various techniques.
.IP (1)
All of these techniques provide better results than the "bare"
ID3 algorithm.
.IP (2)
In general post-pruning of decision trees produces more satisfactory
results than run-time pruning.  This finding has been reported by
Breiman et al. and Niblett and Bratko. Both the accuracy and complexity
of induced rules tend to be improved.
.LP
Originally, ID3 was developed as a tool for inducing
rules in domains without noise but which exhibited a high degree of
nonhomogeneity.  That is, different relationships hold between attributes
in different parts of the problem space.  
In addition, ID3 can deal with a very large number of attributes,
i.e. problems with a high dimensionality.
.LP
Seen as a statistical technique the construction of classification
trees does not rely on the presence of any mathematical model:
it
is non-parametric.  It is precisely the ability of decision trees
to handle data of high dimensionality and non-homogeneity that makes
them suitable for problems for which other statistical techniques
break down. High dimensionality leads to sparsity of data points,
which makes the fitting of parametric models difficult. Non-homogeneity
of data creates even greater problems.
.LP
The results that are available show that the efficient and robust ID3
algorithm,
which has had considerable success in noiseless domains can be
modified to provide high quality induced rules in
noisy real-world domains.
.LP
Our conclusions from this brief survey are two-fold.
Firstly, it would be of great interest to do a direct comparison of
the various post-pruning techniques on a variety of experimental data.
At present no direct comparison has been done between the various methods.
Secondly, the various post-pruning techniques throw up two distinct 
ideas which may usefully be combined to create yet more efficient and
effective tests. These are
.IP (1)
The use of the "Laplacian" error estimate rather than the re-substitution
error estimate for individual nodes.  
.IP (2)
The use of a compromise between tree complexity and
classificational accuracy, rather than a direct attempt to minimise
classificational error.
.LP
Finally it should be noted that the original ID3 algorithm can produce
useful and meaningful results from relatively small amounts of data.
When noise is introduced however much larger volumes of data are required.
This is, of course, a characteristic of many statistical techniques.
.LP
.B
\s+2Acknowledgements\s-2
.R
.LP
I am grateful for useful comment and advice from J. Zhengping
and D. Michie. Ivan Bratko provided much help and encouragement.
This work was partly supported by the Office of Naval Research under
contract N00014-85-G-0243.
.NH 1
REFERENCES
.LP
.in 5
.ti 0
Breiman, L, Friedman, JH, Olshen, RA & Stone CJ (1984),
.I
Classification and Regression Trees,
.R
Belmont: Wadsworth 1984.
.sp
.ti 0
Kononenko, I, Bratko, I & Roskar E (1984),
.I
Experiments in automatic learning of medical diagnostic rules,
.B
Technical Report,
.R
Jozef Stefan Institute, Ljubljana, Yugoslavia 1984.
.sp
.ti 0
Niblett, T. and Bratko, I. (1986),
.I
Learning decision rules in noisy domains,
.R
To appear in
.B
Proceedings of Expert Systems 86.
.R
Cambridge: Cambridge University Press 1986.
.sp
.ti 0
Niblett, T. & Paterson, A. (1982) ACLS MANUAL.
Edinburgh, UK and Champaign, USA:
Intelligent Terminals Ltd.
.sp
.ti 0
Quinlan, JR (1979),
.I
Discovering rules by induction from large collections
of examples,
.R
in
.B
Introductory Readings in Expert Systems
.R
(ed. D Michie) pp. 33-46.
London: Gordon and Breach 1979.
.sp
.ti 0
Quinlan, JR, Compton, PJ, Horn KA & Lazarus, L (1986),
.I
Inductive knowledge acquisition: a case study,
.R
in
.B
Proceedings of the second Australian conference on application of
Expert Systems
.R
Sydney: New South Wales Institute of Technology 1986.
.sp
.ti 0
Quinlan, JR (1983),
.I
Learning from noisy data,
.R
in
.B
Proceedings of the International Machine Learning Workshop
.R
University of Illinois at Urbana Champaign,
pp. 58-64, 1986.
.sp
.ti 0
Shapiro, A. & Niblett, T, (1982),
.I
Automatic induction
of classification rules for a chess end-game,
.R
in
.B
Advances in Computer Chess 3
.R
(ed. MRB Clarke) pp. 73-92.
Oxford: Pergamon 1982.
